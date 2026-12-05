#ifndef HPM53XX_REGS_H
#define HPM53XX_REGS_H

#include <stdint.h>

/* Verified MMIO base addresses from RS6 binary */
#define HPM_ADC0_BASE       0xF3080000UL
#define HPM_ADC1_BASE       0xF3084000UL
#define HPM_SPI1_BASE       0xF0074000UL
#define HPM_DMAV2_BASE      0xF00C8000UL
#define HPM_GPTMR_BASE      0xF00D0000UL
#define HPM_USB0_BASE       0xF26F8000UL
#define HPM_SYSCTL_BASE     0xF4000000UL
#define HPM_IOC_BASE        0xF4040000UL
#define HPM_GPIO0_BASE      0xF40C0000UL
#define HPM_PLIC_BASE       0xE4000000UL

typedef struct {
    volatile uint32_t CONFIG[16];
    volatile uint32_t CONV_CFG1;
    volatile uint32_t ADC_CFG0;
    volatile uint32_t INT_EN;
    volatile uint32_t INT_STS;
    volatile uint32_t BUS_RESULT[16];
} hpm_adc16_t;

typedef struct {
    volatile uint32_t IDREV;
    volatile uint32_t RESERVED0[3];
    volatile uint32_t TRANSFMT;
    volatile uint32_t DIRECTIO;
    volatile uint32_t RESERVED1[2];
    volatile uint32_t TRANSCTRL;
    volatile uint32_t CMD;
    volatile uint32_t ADDR;
    volatile uint32_t DATA;
    volatile uint32_t CTRL;
    volatile uint32_t STATUS;
    volatile uint32_t INTREN;
    volatile uint32_t INTRST;
    volatile uint32_t TIMING;
} hpm_spi_t;

typedef struct {
    volatile uint32_t CTRL;
    volatile uint32_t TRANSIZE;
    volatile uint32_t SRCADDR;
    volatile uint32_t SRCADDRH;
    volatile uint32_t DSTADDR;
    volatile uint32_t DSTADDRH;
    volatile uint32_t LLP;
    volatile uint32_t LLPH;
} hpm_dmav2_ch_t;

typedef struct {
    volatile uint32_t IDREV;
    volatile uint32_t RESERVED0[7];
    volatile uint32_t DMACTRL;
    volatile uint32_t INTSTATUS;
    volatile uint32_t CH_EN;
    volatile uint32_t RESERVED1;
    volatile uint32_t CH_ABORT;
    volatile uint32_t RESERVED2[3];
    hpm_dmav2_ch_t CH[8];
} hpm_dmav2_t;

#define HPM_ADC0  ((hpm_adc16_t *)HPM_ADC0_BASE)
#define HPM_ADC1  ((hpm_adc16_t *)HPM_ADC1_BASE)
#define HPM_SPI1  ((hpm_spi_t *)HPM_SPI1_BASE)
#define HPM_DMAV2 ((hpm_dmav2_t *)HPM_DMAV2_BASE)

#endif /* HPM53XX_REGS_H */
