#include "ws2812.h"

/* Encode 1 WS2812 bit as 4 SPI bits (0 -> 0b1000 = 0x8, 1 -> 0b1110 = 0xE) */
static void encode_byte(uint8_t val, uint8_t *out) {
    for (size_t i = 0; i < 4U; ++i) {
        uint8_t b_hi = (uint8_t)((val >> (7U - 2U * i)) & 1U);
        uint8_t b_lo = (uint8_t)((val >> (6U - 2U * i)) & 1U);
        out[i] = (uint8_t)(((b_hi ? 0x0EU : 0x08U) << 4) | (b_lo ? 0x0EU : 0x08U));
    }
}

size_t ws2812_encode_grb(const ws2812_rgb_t *leds, size_t count,
                         uint8_t brightness_pct, uint8_t *spi_buf, size_t spi_cap) {
    if (!leds || !spi_buf || count == 0U) {
        return 0U;
    }
    const size_t needed = count * WS2812_BYTES_PER_LED;
    if (spi_cap < needed) {
        return 0U;
    }
    const uint8_t pct = (brightness_pct > 100U) ? 100U : brightness_pct;

    for (size_t i = 0; i < count; ++i) {
        const uint8_t g = (uint8_t)(((uint16_t)leds[i].g * pct) / 100U);
        const uint8_t r = (uint8_t)(((uint16_t)leds[i].r * pct) / 100U);
        const uint8_t b = (uint8_t)(((uint16_t)leds[i].b * pct) / 100U);
        uint8_t *dst = spi_buf + (i * WS2812_BYTES_PER_LED);
        encode_byte(g, dst + 0U);
        encode_byte(r, dst + 4U);
        encode_byte(b, dst + 8U);
    }
    return needed;
}
