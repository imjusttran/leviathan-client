#include "tx_api.h"

extern TX_QUEUE queue_usb_evt;
extern TX_QUEUE queue_susp_evt;

void thread_usb_evt_entry(ULONG input) {
    (void)input;
    ULONG evt = 0;
    for (;;) {
        if (_txe_queue_receive(&queue_usb_evt, &evt, TX_WAIT_FOREVER) == TX_SUCCESS) {
            if (evt == 0xFFU) {
                _txe_queue_flush(&queue_usb_evt);
            }
        }
    }
}
