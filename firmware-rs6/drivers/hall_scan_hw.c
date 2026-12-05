#include "hpm53xx_regs.h"
#include "hall_scan.h"

#define RS6_ADC_OVERSAMPLE 4U

int hall_driver_adc_init_common_config(void *adc_base) {
    hpm_adc16_t *adc = (hpm_adc16_t *)adc_base;
    if (!adc) {
        return -1;
    }
    /* Enable ADC16 converter & 16-bit sequence mode */
    adc->CONV_CFG1 = 0x00000001UL;
    adc->ADC_CFG0  = 0x00000010UL;
    return 0;
}

int hall_driver_key_scan_dma_config(void) {
    HPM_DMAV2->DMACTRL = 0x00000001UL;
    return 0;
}

static void hall_mux_select_and_settle(uint32_t bank) {
    /* Drive GPIO MUX address lines [2:0] and allow RC charge bleed to settle */
    volatile uint32_t *gpio_set = (volatile uint32_t *)(HPM_GPIO0_BASE + 0x14UL);
    *gpio_set = (bank & 0x07UL);
    for (volatile uint32_t d = 0; d < 24U; ++d) {
        __asm__ volatile("" ::: "memory");
    }
    /* Dummy read to flush sample-and-hold capacitor charge from previous bank */
    (void)HPM_ADC0->BUS_RESULT[0];
    (void)HPM_ADC1->BUS_RESULT[0];
}

void hall_scan_poll_all_keys(uint16_t *out_raw, uint32_t key_count) {
    if (!out_raw) {
        return;
    }
    const uint32_t limit = (key_count > RS6_MAX_KEYS) ? RS6_MAX_KEYS : key_count;
    uint32_t idx = 0U;

    for (uint32_t bank = 0; bank < RS6_MUX_BANKS && idx < limit; ++bank) {
        hall_mux_select_and_settle(bank);
        for (uint32_t ch = 0; ch < RS6_ADC_CHANNELS && idx < limit; ++ch) {
            const hpm_adc16_t *adc = (ch < 8U) ? HPM_ADC0 : HPM_ADC1;
            const uint32_t hw_ch = ch & 0x07U;
            uint32_t acc = 0U;
            for (uint32_t os = 0; os < RS6_ADC_OVERSAMPLE; ++os) {
                acc += (uint32_t)(adc->BUS_RESULT[hw_ch] & 0xFFFFU);
            }
            out_raw[idx++] = (uint16_t)(acc / RS6_ADC_OVERSAMPLE);
        }
    }
}
