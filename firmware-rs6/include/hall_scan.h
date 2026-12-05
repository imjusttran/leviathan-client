#ifndef HALL_SCAN_H
#define HALL_SCAN_H

#include <stdbool.h>
#include <stdint.h>

#define RS6_MAX_KEYS          68U
#define RS6_ADC_CHANNELS      16U
#define RS6_MUX_BANKS         5U  /* 5 * 16 = 80 slots covering 68 keys */
#define RS6_TRAVEL_MAX_UM     4000U

typedef struct {
    uint16_t raw_rest;              /* Unpressed ADC baseline */
    uint16_t raw_bottom;            /* Bottom-out ADC reading */
    uint16_t actuation_um;          /* Static actuation point in micrometers */
    uint16_t rt_press_um;           /* Rapid Trigger press sensitivity (um) */
    uint16_t rt_release_um;         /* Rapid Trigger release sensitivity (um) */
    uint16_t top_deadzone_um;       /* Rest deadzone (default ~150 um) */
    uint16_t bottom_deadzone_um;    /* Bottom hold deadzone (default ~200 um) */
    uint8_t  rt_enabled;            /* 1 = Rapid Trigger active */
    uint8_t  continuous_rt;         /* 1 = Continuous RT down to top_deadzone */
    uint8_t  release_confirm_scans; /* Consecutive scans required to release (>=1) */
} rs6_key_cfg_t;

typedef struct {
    uint16_t median_win[3];         /* 3-sample median spike-rejection window */
    uint8_t  win_idx;
    uint32_t filtered_adc_q8;       /* Q8 fixed-point EMA filtered ADC value */
    uint16_t idle_ticks;            /* Consecutive undisturbed ticks near rest */
    uint8_t  filter_init;

    uint16_t travel_um;             /* Current computed travel [0..4000] um */
    uint16_t extrema_um;            /* Tracked peak/trough for Rapid Trigger */
    uint8_t  release_streak;        /* Asymmetric release de-glitch counter */
    uint8_t  pressed;               /* 1 = logically pressed, 0 = released */
} rs6_key_state_t;

/* Pure-core signal conditioning & Hall/RT math (0 hardware dependencies) */
uint16_t hall_filter_sample(rs6_key_state_t *st, uint16_t raw_adc);
void hall_update_baseline(rs6_key_cfg_t *cfg, rs6_key_state_t *st,
                          uint16_t filtered_adc, uint16_t rest_band_adc,
                          uint16_t idle_threshold_ticks);
uint16_t hall_adc_to_travel_um(uint16_t filtered_adc, uint16_t raw_rest, uint16_t raw_bottom);
bool hall_eval_rapid_trigger(const rs6_key_cfg_t *cfg, rs6_key_state_t *st, uint16_t travel_um);

/* Hardware driver functions (hall_scan_hw.c) */
int hall_driver_adc_init_common_config(void *adc_base);
int hall_driver_key_scan_dma_config(void);
void hall_scan_poll_all_keys(uint16_t *out_raw, uint32_t key_count);

#endif /* HALL_SCAN_H */
