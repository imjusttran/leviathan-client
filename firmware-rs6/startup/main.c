#include "tx_api.h"
#include "protocol.h"
#include "usb_descriptors.h"

TX_QUEUE             queue_usb_evt;
TX_QUEUE             queue_susp_evt;
TX_QUEUE             queue_hid_kbd;
TX_QUEUE             queue_hid_raw_in;
TX_QUEUE             queue_hid_raw_out;
TX_BLOCK_POOL        blockpool_hid_kbd;
TX_BLOCK_POOL        blockpool_hid_raw_in;
TX_BLOCK_POOL        blockpool_hid_raw_out;
TX_EVENT_FLAGS_GROUP eventflags_usb;

static TX_THREAD thread_main;
static TX_THREAD thread_usb_evt;
static TX_THREAD thread_hid_kbd;
static TX_THREAD thread_hid_raw;

static ULONG queue_usb_evt_pool[16];
static ULONG queue_susp_evt_pool[8];
static ULONG queue_hid_kbd_pool[16];
static ULONG queue_hid_raw_in_pool[8];
static ULONG queue_hid_raw_out_pool[8];

static uint8_t blockpool_hid_kbd_pool[8 * (RS6_KBD_REPORT_SIZE + sizeof(void *))];
static uint8_t blockpool_hid_raw_in_pool[4 * (RS6_RAW_REPORT_SIZE + sizeof(void *))];
static uint8_t blockpool_hid_raw_out_pool[4 * (RS6_RAW_REPORT_SIZE + sizeof(void *))];

static ULONG thread_main_stack[512];
static ULONG thread_usb_evt_stack[256];
static ULONG thread_hid_kbd_stack[256];
static ULONG thread_hid_raw_stack[512];

void thread_main_entry(ULONG input);
void thread_usb_evt_entry(ULONG input);
void thread_hid_kbd_entry(ULONG input);
void thread_hid_raw_entry(ULONG input);

void tx_application_define(void *first_unused_memory) {
    (void)first_unused_memory;

    _txe_queue_create(&queue_usb_evt, "queue usb evt", 1, queue_usb_evt_pool, sizeof(queue_usb_evt_pool));
    _txe_queue_create(&queue_susp_evt, "queue susp evt", 1, queue_susp_evt_pool, sizeof(queue_susp_evt_pool));
    _txe_queue_create(&queue_hid_kbd, "queue hid kbd", 1, queue_hid_kbd_pool, sizeof(queue_hid_kbd_pool));
    _txe_queue_create(&queue_hid_raw_in, "queue hid raw in", 1, queue_hid_raw_in_pool, sizeof(queue_hid_raw_in_pool));
    _txe_queue_create(&queue_hid_raw_out, "queue hid raw out", 1, queue_hid_raw_out_pool, sizeof(queue_hid_raw_out_pool));

    _txe_block_pool_create(&blockpool_hid_kbd, "blockpool hid kbd", RS6_KBD_REPORT_SIZE,
                           blockpool_hid_kbd_pool, sizeof(blockpool_hid_kbd_pool));
    _txe_block_pool_create(&blockpool_hid_raw_in, "blockpool hid raw in", RS6_RAW_REPORT_SIZE,
                           blockpool_hid_raw_in_pool, sizeof(blockpool_hid_raw_in_pool));
    _txe_block_pool_create(&blockpool_hid_raw_out, "blockpool hid raw out", RS6_RAW_REPORT_SIZE,
                           blockpool_hid_raw_out_pool, sizeof(blockpool_hid_raw_out_pool));

    _txe_event_flags_create(&eventflags_usb, "eventflags usb");

    _txe_thread_create(&thread_main, "thread main", thread_main_entry, 0,
                       thread_main_stack, sizeof(thread_main_stack), 4, 4, 1, TX_AUTO_START);
    _txe_thread_create(&thread_usb_evt, "thread usb_evt", thread_usb_evt_entry, 0,
                       thread_usb_evt_stack, sizeof(thread_usb_evt_stack), 2, 2, 1, TX_AUTO_START);
    _txe_thread_create(&thread_hid_kbd, "thread hid kdb", thread_hid_kbd_entry, 0,
                       thread_hid_kbd_stack, sizeof(thread_hid_kbd_stack), 1, 1, 1, TX_AUTO_START);
    _txe_thread_create(&thread_hid_raw, "thread hid raw", thread_hid_raw_entry, 0,
                       thread_hid_raw_stack, sizeof(thread_hid_raw_stack), 3, 3, 1, TX_AUTO_START);
}

int main(void) {
    hpm_crypto_init_default();
    keyboard_init();
    protocol_pre_init();
    tx_kernel_enter();
    return 0;
}
