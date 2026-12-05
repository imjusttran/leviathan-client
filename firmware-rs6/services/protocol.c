#include "protocol.h"
#include "hpm53xx_regs.h"
#include "ws2812.h"
#include <string.h>

rs6_device_state_t g_rs6_dev;

int hpm_crypto_init_default(void) {
    return 0;
}

int keyboard_init(void) {
    memset(&g_rs6_dev, 0, sizeof(g_rs6_dev));
    g_rs6_dev.fw_version = 0x02020001UL;
    g_rs6_dev.poll_rate_hz = 8000U;
    g_rs6_dev.rgb_brightness = 80U;
    for (uint32_t i = 0; i < RS6_MAX_KEYS; ++i) {
        g_rs6_dev.keys[i].raw_rest              = 3200U;
        g_rs6_dev.keys[i].raw_bottom            = 1400U;
        g_rs6_dev.keys[i].actuation_um          = 1500U;
        g_rs6_dev.keys[i].rt_press_um           = 300U;
        g_rs6_dev.keys[i].rt_release_um         = 300U;
        g_rs6_dev.keys[i].top_deadzone_um       = 150U;
        g_rs6_dev.keys[i].bottom_deadzone_um    = 200U;
        g_rs6_dev.keys[i].rt_enabled            = 1U;
        g_rs6_dev.keys[i].continuous_rt         = 1U;
        g_rs6_dev.keys[i].release_confirm_scans = 2U;
    }
    hall_driver_adc_init_common_config(HPM_ADC0);
    hall_driver_adc_init_common_config(HPM_ADC1);
    hall_driver_key_scan_dma_config();
    ws2812_driver_init();
    return 0;
}

int protocol_pre_init(void) {
    return 0;
}

int protocol_post_init(void) {
    return 0;
}
