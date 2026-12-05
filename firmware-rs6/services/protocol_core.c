#include "protocol.h"
#include <string.h>

static void write_u16_le(uint8_t *p, uint16_t v) {
    p[0] = (uint8_t)(v & 0xFFU);
    p[1] = (uint8_t)((v >> 8) & 0xFFU);
}

static uint16_t read_u16_le(const uint8_t *p) {
    return (uint16_t)p[0] | ((uint16_t)p[1] << 8);
}

int protocol_handle_packet(rs6_device_state_t *dev,
                           const uint8_t rx[RS6_PROTO_PKT_SIZE],
                           uint8_t tx[RS6_PROTO_PKT_SIZE]) {
    if (!dev || !rx || !tx) {
        return -1;
    }
    memset(tx, 0, RS6_PROTO_PKT_SIZE);
    const uint8_t cmd = rx[0];
    tx[0] = cmd;
    tx[1] = 0x00U; /* Status: 0 = OK */

    switch (cmd) {
    case RS6_CMD_GET_INFO:
        tx[2] = (uint8_t)(dev->fw_version & 0xFFU);
        tx[3] = (uint8_t)((dev->fw_version >> 8) & 0xFFU);
        tx[4] = (uint8_t)((dev->fw_version >> 16) & 0xFFU);
        tx[5] = (uint8_t)((dev->fw_version >> 24) & 0xFFU);
        write_u16_le(&tx[6], dev->poll_rate_hz);
        tx[8] = RS6_MAX_KEYS;
        return 0;

    case RS6_CMD_SET_KEYMAP: {
        const uint8_t layer = rx[1];
        const uint8_t key_idx = rx[2];
        if (layer >= 4U || key_idx >= RS6_MAX_KEYS) {
            tx[1] = 0x01U;
            return -2;
        }
        dev->keymap[layer][key_idx] = read_u16_le(&rx[3]);
        return 0;
    }

    case RS6_CMD_GET_KEYMAP: {
        const uint8_t layer = rx[1];
        const uint8_t key_idx = rx[2];
        if (layer >= 4U || key_idx >= RS6_MAX_KEYS) {
            tx[1] = 0x01U;
            return -2;
        }
        write_u16_le(&tx[2], dev->keymap[layer][key_idx]);
        return 0;
    }

    case RS6_CMD_SET_RT_CFG: {
        const uint8_t key_idx = rx[1];
        if (key_idx >= RS6_MAX_KEYS) {
            tx[1] = 0x01U;
            return -2;
        }
        dev->keys[key_idx].actuation_um          = read_u16_le(&rx[2]);
        dev->keys[key_idx].rt_press_um           = read_u16_le(&rx[4]);
        dev->keys[key_idx].rt_release_um         = read_u16_le(&rx[6]);
        dev->keys[key_idx].rt_enabled            = rx[8] ? 1U : 0U;
        dev->keys[key_idx].top_deadzone_um       = read_u16_le(&rx[9]);
        dev->keys[key_idx].bottom_deadzone_um    = read_u16_le(&rx[11]);
        dev->keys[key_idx].continuous_rt         = rx[13] ? 1U : 0U;
        dev->keys[key_idx].release_confirm_scans = (rx[14] > 0U) ? rx[14] : 2U;
        return 0;
    }

    case RS6_CMD_GET_RT_CFG: {
        const uint8_t key_idx = rx[1];
        if (key_idx >= RS6_MAX_KEYS) {
            tx[1] = 0x01U;
            return -2;
        }
        write_u16_le(&tx[2], dev->keys[key_idx].actuation_um);
        write_u16_le(&tx[4], dev->keys[key_idx].rt_press_um);
        write_u16_le(&tx[6], dev->keys[key_idx].rt_release_um);
        tx[8] = dev->keys[key_idx].rt_enabled;
        write_u16_le(&tx[9], dev->keys[key_idx].top_deadzone_um);
        write_u16_le(&tx[11], dev->keys[key_idx].bottom_deadzone_um);
        tx[13] = dev->keys[key_idx].continuous_rt;
        tx[14] = dev->keys[key_idx].release_confirm_scans;
        return 0;
    }

    case RS6_CMD_SET_RGB:
        dev->rgb_mode = rx[1];
        dev->rgb_brightness = (rx[2] > 100U) ? 100U : rx[2];
        return 0;

    case RS6_CMD_SET_POLL_RATE: {
        const uint16_t hz = read_u16_le(&rx[1]);
        if (hz != 125U && hz != 250U && hz != 500U && hz != 1000U &&
            hz != 2000U && hz != 4000U && hz != 8000U) {
            tx[1] = 0x02U;
            return -3;
        }
        dev->poll_rate_hz = hz;
        return 0;
    }

    case RS6_CMD_ENTER_BOOT:
        dev->boot_requested = 1U;
        return 0;

    default:
        tx[1] = 0xFFU; /* Unknown command */
        return -1;
    }
}
