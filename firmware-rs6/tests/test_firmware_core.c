#include <assert.h>
#include <stdio.h>
#include <string.h>

#include "hall_scan.h"
#include "protocol.h"
#include "usb_descriptors.h"
#include "ws2812.h"

static void test_hall_adc_mapping_and_monotonic(void) {
    assert(hall_adc_to_travel_um(3200, 3200, 1400) == 0);
    assert(hall_adc_to_travel_um(3500, 3200, 1400) == 0);
    assert(hall_adc_to_travel_um(1400, 3200, 1400) == 4000);
    assert(hall_adc_to_travel_um(1000, 3200, 1400) == 4000);
    assert(hall_adc_to_travel_um(2000, 2000, 2000) == 0);

    uint16_t prev = 0;
    for (uint16_t adc = 3200; adc >= 1400; adc -= 10) {
        uint16_t um = hall_adc_to_travel_um(adc, 3200, 1400);
        assert(um >= prev);
        prev = um;
    }
}

static void test_adc_filter_rejects_emi_spike(void) {
    rs6_key_state_t st = {0};
    uint16_t f = hall_filter_sample(&st, 1800);
    assert(f == 1800);
    f = hall_filter_sample(&st, 1802);
    /* Single-frame huge spike (e.g. WS2812 rail noise) must be suppressed by median3 */
    f = hall_filter_sample(&st, 3100);
    assert(f >= 1795 && f <= 1810);
}

static void test_hold_stability_no_false_release(void) {
    rs6_key_cfg_t cfg = {
        .raw_rest = 3200,
        .raw_bottom = 1400,
        .actuation_um = 1500,
        .rt_press_um = 200,
        .rt_release_um = 200,
        .top_deadzone_um = 150,
        .bottom_deadzone_um = 200,
        .rt_enabled = 1,
        .continuous_rt = 1,
        .release_confirm_scans = 2
    };
    rs6_key_state_t st = {0};

    /* Press down to bottom-out (4000 um) */
    assert(hall_eval_rapid_trigger(&cfg, &st, 2000));
    assert(hall_eval_rapid_trigger(&cfg, &st, 4000));

    /* Bottom-out micro-wobble within bottom_deadzone (3820..4000 um) must NEVER release */
    assert(hall_eval_rapid_trigger(&cfg, &st, 3850));
    assert(hall_eval_rapid_trigger(&cfg, &st, 3810));
    assert(hall_eval_rapid_trigger(&cfg, &st, 3950));

    /* Single-scan transient dip below release threshold must NOT release (confirm=2) */
    assert(hall_eval_rapid_trigger(&cfg, &st, 3400));
    /* Next scan recovers -> streak resets, key remains held */
    assert(hall_eval_rapid_trigger(&cfg, &st, 3750));

    /* Genuine sustained lift (2 consecutive scans) DOES release */
    assert(hall_eval_rapid_trigger(&cfg, &st, 3450)); /* scan 1 */
    assert(!hall_eval_rapid_trigger(&cfg, &st, 3400)); /* scan 2 -> released */

    /* Continuous RT: re-presses immediately at 3650 without returning above 1500 */
    assert(hall_eval_rapid_trigger(&cfg, &st, 3650));
}

static void test_thermal_baseline_drift_compensation(void) {
    rs6_key_cfg_t cfg = {.raw_rest = 3200, .raw_bottom = 1400};
    rs6_key_state_t st = {0};
    for (int i = 0; i < 200; ++i) {
        hall_update_baseline(&cfg, &st, 3220, 40, 100);
    }
    assert(cfg.raw_rest == 3202);
}

static void test_ws2812_and_protocol(void) {
    const ws2812_rgb_t led = {.r = 0xFF, .g = 0x00, .b = 0x00};
    uint8_t buf[WS2812_BYTES_PER_LED];
    assert(ws2812_encode_grb(&led, 1, 100, buf, sizeof(buf)) == 12);
    for (int i = 0; i < 4; ++i) assert(buf[i] == 0x88);
    for (int i = 4; i < 8; ++i) assert(buf[i] == 0xEE);
    for (int i = 8; i < 12; ++i) assert(buf[i] == 0x88);

    assert(sizeof(rs6_hid_raw_report_desc) == 36);
    assert(sizeof(rs6_hid_kbd_report_desc) == 231);

    rs6_device_state_t dev;
    memset(&dev, 0, sizeof(dev));
    dev.fw_version = 0x02020001U;
    dev.poll_rate_hz = 8000U;
    uint8_t rx[RS6_PROTO_PKT_SIZE] = {0};
    uint8_t tx[RS6_PROTO_PKT_SIZE] = {0};

    rx[0] = RS6_CMD_SET_RT_CFG;
    rx[1] = 0;
    rx[2] = 0xDC; rx[3] = 0x05; /* 1500 um */
    rx[4] = 0xC8; rx[5] = 0x00; /* 200 um */
    rx[6] = 0xC8; rx[7] = 0x00; /* 200 um */
    rx[8] = 1;
    rx[9] = 0x96; rx[10] = 0x00; /* 150 um top dz */
    rx[11] = 0xC8; rx[12] = 0x00; /* 200 um bot dz */
    rx[13] = 1;
    rx[14] = 2;
    assert(protocol_handle_packet(&dev, rx, tx) == 0);
    assert(dev.keys[0].bottom_deadzone_um == 200);
    assert(dev.keys[0].release_confirm_scans == 2);
}

int main(void) {
    test_hall_adc_mapping_and_monotonic();
    test_adc_filter_rejects_emi_spike();
    test_hold_stability_no_false_release();
    test_thermal_baseline_drift_compensation();
    test_ws2812_and_protocol();
    puts("ALL_RS6_STABILITY_TESTS_PASSED");
    return 0;
}
