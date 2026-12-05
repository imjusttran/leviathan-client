#include "tx_api.h"
#include "usb_descriptors.h"

extern TX_QUEUE             queue_hid_kbd;
extern TX_BLOCK_POOL        blockpool_hid_kbd;
extern TX_EVENT_FLAGS_GROUP eventflags_usb;

int usbd_ep_start_write(uint8_t busid, uint8_t ep, const uint8_t *data, uint32_t data_len);

void thread_hid_kbd_entry(ULONG input) {
    (void)input;
    void *report = 0;
    ULONG actual_flags = 0;

    for (;;) {
        if (_txe_queue_receive(&queue_hid_kbd, &report, TX_WAIT_FOREVER) == TX_SUCCESS) {
            if (usbd_ep_start_write(0, RS6_EP_KBD_IN, (const uint8_t *)report, RS6_KBD_REPORT_SIZE) == 0) {
                /* Wait for USB DMA IN completion BEFORE releasing block back to pool */
                _txe_event_flags_get(&eventflags_usb, 0x00000100UL, TX_AND_CLEAR,
                                     &actual_flags, TX_WAIT_FOREVER);
            }
            _txe_block_release(report);
        }
    }
}
