#include "tx_api.h"
#include "hall_scan.h"
#include "protocol.h"
#include "usb_descriptors.h"
#include <string.h>

extern TX_QUEUE      queue_hid_kbd;
extern TX_BLOCK_POOL blockpool_hid_kbd;
extern rs6_device_state_t g_rs6_dev;

static rs6_key_state_t s_key_states[RS6_MAX_KEYS];
static uint16_t s_adc_raw[RS6_MAX_KEYS];

void thread_main_entry(ULONG input) {
    (void)input;
    protocol_post_init();
    uint8_t kbd_dirty = 0U;

    for (;;) {
        hall_scan_poll_all_keys(s_adc_raw, RS6_MAX_KEYS);
        uint8_t nkro[RS6_KBD_REPORT_SIZE];
        memset(nkro, 0, sizeof(nkro));
        nkro[0] = 0x06U; /* Report ID 6: NKRO */

        for (uint32_t k = 0; k < RS6_MAX_KEYS; ++k) {
            const uint16_t filt = hall_filter_sample(&s_key_states[k], s_adc_raw[k]);
            hall_update_baseline(&g_rs6_dev.keys[k], &s_key_states[k], filt, 40U, 2000U);
            const uint16_t um = hall_adc_to_travel_um(
                filt, g_rs6_dev.keys[k].raw_rest, g_rs6_dev.keys[k].raw_bottom);
            const uint8_t prev = s_key_states[k].pressed;
            const bool down = hall_eval_rapid_trigger(&g_rs6_dev.keys[k], &s_key_states[k], um);
            if (s_key_states[k].pressed != prev) {
                kbd_dirty = 1U;
            }
            if (down) {
                const uint16_t kc = g_rs6_dev.keymap[0][k];
                if (kc >= 0xE0U && kc <= 0xE7U) {
                    nkro[1] |= (uint8_t)(1U << (kc - 0xE0U));
                } else if (kc > 0U && kc < 240U) {
                    nkro[2U + (kc >> 3)] |= (uint8_t)(1U << (kc & 7U));
                }
            }
        }

        /* Retain dirty flag on backpressure so host never misses a press/release */
        if (kbd_dirty) {
            void *report = 0;
            if (_txe_block_allocate(&blockpool_hid_kbd, &report, TX_NO_WAIT) == TX_SUCCESS) {
                memcpy(report, nkro, RS6_KBD_REPORT_SIZE);
                if (_txe_queue_send(&queue_hid_kbd, &report, TX_NO_WAIT) == TX_SUCCESS) {
                    kbd_dirty = 0U;
                } else {
                    _txe_block_release(report);
                }
            }
        }
    }
}
