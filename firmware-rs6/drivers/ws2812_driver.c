#include "hpm53xx_regs.h"
#include "ws2812.h"

static uint8_t s_spi_tx_buf[RS6_MAX_LEDS * WS2812_BYTES_PER_LED];

int ws2812_driver_init(void) {
    /* Configure SPI1 @ 3.2 MHz (4 bits per WS2812 symbol = 800 kHz bit rate) */
    HPM_SPI1->TIMING = 0x00000004UL;
    HPM_SPI1->TRANSFMT = 0x00070000UL; /* 8-bit MSB-first */
    return 0;
}

int ws2812_driver_flush(const ws2812_rgb_t *leds, size_t count, uint8_t brightness_pct) {
    const size_t nbytes = ws2812_encode_grb(leds, count, brightness_pct,
                                            s_spi_tx_buf, sizeof(s_spi_tx_buf));
    if (nbytes == 0U) {
        return -1;
    }
    /* Trigger DMAV2 CH0 -> SPI1->DATA */
    HPM_DMAV2->CH[0].SRCADDR  = (uint32_t)(uintptr_t)s_spi_tx_buf;
    HPM_DMAV2->CH[0].DSTADDR  = (uint32_t)(uintptr_t)&HPM_SPI1->DATA;
    HPM_DMAV2->CH[0].TRANSIZE = (uint32_t)nbytes;
    HPM_DMAV2->CH_EN |= 0x01UL;
    return 0;
}
