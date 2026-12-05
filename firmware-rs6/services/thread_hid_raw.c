#include "tx_api.h"
#include "protocol.h"
#include "usb_descriptors.h"

extern TX_QUEUE             queue_hid_raw_in;
extern TX_QUEUE             queue_hid_raw_out;
extern TX_BLOCK_POOL        blockpool_hid_raw_in;
extern TX_BLOCK_POOL        blockpool_hid_raw_out;
extern TX_EVENT_FLAGS_GROUP eventflags_usb;
extern rs6_device_state_t   g_rs6_dev;

int usbd_ep_start_write(uint8_t busid, uint8_t ep, const uint8_t *data, uint32_t data_len);

void thread_hid_raw_entry(ULONG input) {
    (void)input;
    void *rx_buf = 0;
    void *tx_buf = 0;
    ULONG actual_flags = 0;

    for (;;) {
        if (_txe_queue_receive(&queue_hid_raw_out, &rx_buf, TX_WAIT_FOREVER) == TX_SUCCESS) {
            if (_txe_block_allocate(&blockpool_hid_raw_in, &tx_buf, TX_WAIT_FOREVER) == TX_SUCCESS) {
                protocol_handle_packet(&g_rs6_dev, (const uint8_t *)rx_buf, (uint8_t *)tx_buf);
                _txe_event_flags_get(&eventflags_usb, 0x00000100UL, TX_AND_CLEAR,
                                     &actual_flags, TX_WAIT_FOREVER);
                usbd_ep_start_write(0, RS6_EP_RAW_IN, (const uint8_t *)tx_buf, RS6_RAW_REPORT_SIZE);
                _txe_block_release(tx_buf);
            }
            _txe_block_release(rx_buf);
        }
    }
}
