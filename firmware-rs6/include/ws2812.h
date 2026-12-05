#ifndef WS2812_H
#define WS2812_H

#include <stddef.h>
#include <stdint.h>

#define RS6_MAX_LEDS 68U
#define WS2812_BYTES_PER_LED 12U /* 24 bits * 4 SPI bits/bit = 96 bits = 12 bytes */

typedef struct {
    uint8_t r;
    uint8_t g;
    uint8_t b;
} ws2812_rgb_t;

/* Pure-core SPI-bitstream encoder (GRB order, 4-bit SPI symbol per WS2812 bit) */
size_t ws2812_encode_grb(const ws2812_rgb_t *leds, size_t count,
                         uint8_t brightness_pct, uint8_t *spi_buf, size_t spi_cap);

/* Hardware driver functions (ws2812_driver.c) */
int ws2812_driver_init(void);
int ws2812_driver_flush(const ws2812_rgb_t *leds, size_t count, uint8_t brightness_pct);

#endif /* WS2812_H */
