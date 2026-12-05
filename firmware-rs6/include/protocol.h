#ifndef PROTOCOL_H
#define PROTOCOL_H

#include <stddef.h>
#include <stdint.h>
#include "hall_scan.h"

#define RS6_PROTO_PKT_SIZE 384U

/* ATK RS6 384-byte Vendor Raw HID command IDs */
typedef enum {
    RS6_CMD_GET_INFO      = 0x01,
    RS6_CMD_SET_KEYMAP    = 0x02,
    RS6_CMD_GET_KEYMAP    = 0x03,
    RS6_CMD_SET_RT_CFG    = 0x04,
    RS6_CMD_GET_RT_CFG    = 0x05,
    RS6_CMD_SET_RGB       = 0x06,
    RS6_CMD_CALIBRATE     = 0x07,
    RS6_CMD_SET_POLL_RATE = 0x08,
    RS6_CMD_ENTER_BOOT    = 0xF0
} rs6_cmd_t;

typedef struct {
    uint32_t fw_version;
    uint16_t poll_rate_hz;
    uint8_t  rgb_mode;
    uint8_t  rgb_brightness;
    uint8_t  boot_requested;
    rs6_key_cfg_t keys[RS6_MAX_KEYS];
    uint16_t keymap[4][RS6_MAX_KEYS];
} rs6_device_state_t;

/* Pure-core protocol dispatcher (0 RTOS/USB dependencies) */
int protocol_handle_packet(rs6_device_state_t *dev,
                           const uint8_t rx[RS6_PROTO_PKT_SIZE],
                           uint8_t tx[RS6_PROTO_PKT_SIZE]);

/* RTOS / Crypto lifecycle (protocol.c) */
int hpm_crypto_init_default(void);
int keyboard_init(void);
int protocol_pre_init(void);
int protocol_post_init(void);

#endif /* PROTOCOL_H */
