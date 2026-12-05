#ifndef TX_API_H
#define TX_API_H

#include <stdint.h>

typedef uint32_t UINT;
typedef uint32_t ULONG;
typedef uint8_t  UCHAR;
typedef void     VOID;

#define TX_SUCCESS          0x00U
#define TX_WAIT_FOREVER     0xFFFFFFFFUL
#define TX_NO_WAIT          0x00000000UL
#define TX_OR_CLEAR         0x02U
#define TX_AND_CLEAR        0x03U
#define TX_AUTO_START       0x01U

typedef struct { ULONG opaque[16]; } TX_THREAD;
typedef struct { ULONG opaque[8]; }  TX_QUEUE;
typedef struct { ULONG opaque[8]; }  TX_BLOCK_POOL;
typedef struct { ULONG opaque[4]; }  TX_EVENT_FLAGS_GROUP;

UINT _txe_thread_create(TX_THREAD *t, const char *name, void (*entry)(ULONG),
                        ULONG input, void *stack, ULONG stack_size,
                        UINT prio, UINT preempt, ULONG slice, UINT auto_start);
UINT _txe_queue_create(TX_QUEUE *q, const char *name, UINT msg_size,
                       void *start, ULONG size);
UINT _txe_queue_send(TX_QUEUE *q, void *src, ULONG wait);
UINT _txe_queue_receive(TX_QUEUE *q, void *dst, ULONG wait);
UINT _txe_queue_flush(TX_QUEUE *q);
UINT _txe_block_pool_create(TX_BLOCK_POOL *p, const char *name, ULONG block_size,
                            void *start, ULONG pool_size);
UINT _txe_block_allocate(TX_BLOCK_POOL *p, void **ptr, ULONG wait);
UINT _txe_block_release(void *ptr);
UINT _txe_event_flags_create(TX_EVENT_FLAGS_GROUP *g, const char *name);
UINT _txe_event_flags_get(TX_EVENT_FLAGS_GROUP *g, ULONG req, UINT opt,
                          ULONG *actual, ULONG wait);
UINT _txe_event_flags_set(TX_EVENT_FLAGS_GROUP *g, ULONG flags, UINT opt);
void tx_kernel_enter(void);

#endif /* TX_API_H */
