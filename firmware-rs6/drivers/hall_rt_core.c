#include "hall_scan.h"

static uint16_t median3(uint16_t a, uint16_t b, uint16_t c) {
    if (a > b) { uint16_t t = a; a = b; b = t; }
    if (b > c) { b = c; }
    return (a > b) ? a : b;
}

uint16_t hall_filter_sample(rs6_key_state_t *st, uint16_t raw_adc) {
    if (!st) {
        return raw_adc;
    }
    if (!st->filter_init) {
        st->median_win[0] = raw_adc;
        st->median_win[1] = raw_adc;
        st->median_win[2] = raw_adc;
        st->win_idx = 0U;
        st->filtered_adc_q8 = (uint32_t)raw_adc << 8;
        st->filter_init = 1U;
        return raw_adc;
    }

    st->median_win[st->win_idx] = raw_adc;
    st->win_idx = (uint8_t)((st->win_idx + 1U) % 3U);
    const uint16_t med = median3(st->median_win[0], st->median_win[1], st->median_win[2]);

    /* Adaptive EMA: heavy smoothing when holding steady (kills micro-jitter),
     * fast tracking on intentional rapid keystroke edges. */
    const uint32_t med_q8 = (uint32_t)med << 8;
    const uint32_t prev_q8 = st->filtered_adc_q8;
    const uint32_t diff = (med_q8 > prev_q8) ? (med_q8 - prev_q8) : (prev_q8 - med_q8);

    uint32_t shift = 3U; /* alpha = 1/8 when steady (< ~16 ADC counts) */
    if (diff > (48U << 8)) {
        shift = 0U;      /* Instant snap on large fast travel delta */
    } else if (diff > (16U << 8)) {
        shift = 1U;      /* alpha = 1/2 on medium motion */
    }

    if (shift == 0U) {
        st->filtered_adc_q8 = med_q8;
    } else if (med_q8 >= prev_q8) {
        st->filtered_adc_q8 = prev_q8 + ((med_q8 - prev_q8) >> shift);
    } else {
        st->filtered_adc_q8 = prev_q8 - ((prev_q8 - med_q8) >> shift);
    }
    return (uint16_t)((st->filtered_adc_q8 + 128U) >> 8);
}

void hall_update_baseline(rs6_key_cfg_t *cfg, rs6_key_state_t *st,
                          uint16_t filtered_adc, uint16_t rest_band_adc,
                          uint16_t idle_threshold_ticks) {
    if (!cfg || !st || st->pressed) {
        if (st) { st->idle_ticks = 0U; }
        return;
    }
    const uint16_t diff = (filtered_adc > cfg->raw_rest)
                              ? (uint16_t)(filtered_adc - cfg->raw_rest)
                              : (uint16_t)(cfg->raw_rest - filtered_adc);
    if (diff == 0U || diff > rest_band_adc) {
        st->idle_ticks = 0U;
        return;
    }
    if (++st->idle_ticks >= idle_threshold_ticks) {
        st->idle_ticks = 0U;
        cfg->raw_rest = (filtered_adc > cfg->raw_rest)
                            ? (uint16_t)(cfg->raw_rest + 1U)
                            : (uint16_t)(cfg->raw_rest - 1U);
    }
}

/* Dipole-compensated non-linear ADC -> travel(um) mapping.
 * Magnetic flux B(d) ~ 1/(d + c)^2: delta_B grows faster near bottom-out than top-out.
 * Piecewise quadratic/linear blend prevents top-zone noise amplification and bottom compression. */
uint16_t hall_adc_to_travel_um(uint16_t filtered_adc, uint16_t raw_rest, uint16_t raw_bottom) {
    if (raw_rest == raw_bottom) {
        return 0U;
    }

    uint32_t span;
    uint32_t delta;
    if (raw_rest > raw_bottom) {
        if (filtered_adc >= raw_rest) { return 0U; }
        if (filtered_adc <= raw_bottom) { return RS6_TRAVEL_MAX_UM; }
        span = (uint32_t)(raw_rest - raw_bottom);
        delta = (uint32_t)(raw_rest - filtered_adc);
    } else {
        if (filtered_adc <= raw_rest) { return 0U; }
        if (filtered_adc >= raw_bottom) { return RS6_TRAVEL_MAX_UM; }
        span = (uint32_t)(raw_bottom - raw_rest);
        delta = (uint32_t)(filtered_adc - raw_rest);
    }

    /* Normalized flux ratio x in Q12 [0..4096]; inverse-square linearization:
     * travel_norm = (3*x - x^2/4096) / 2 approximated safely in u32 -> gentle boost at top,
     * keeping monotonic strict ordering across full [0..4000] um range. */
    const uint32_t x_q12 = (delta << 12) / span;
    const uint32_t x2_q12 = (x_q12 * x_q12) >> 12;
    /* Blend: 65% linear + 35% sqrt-like concave correction (2*x - x^2) */
    const uint32_t concave_q12 = (2U * x_q12 > x2_q12) ? (2U * x_q12 - x2_q12) : x_q12;
    const uint32_t norm_q12 = (x_q12 * 65U + concave_q12 * 35U) / 100U;
    const uint32_t travel = (norm_q12 * RS6_TRAVEL_MAX_UM) >> 12;
    return (travel > RS6_TRAVEL_MAX_UM) ? RS6_TRAVEL_MAX_UM : (uint16_t)travel;
}

bool hall_eval_rapid_trigger(const rs6_key_cfg_t *cfg, rs6_key_state_t *st, uint16_t travel_um) {
    if (!cfg || !st) {
        return false;
    }
    const uint16_t clamped = (travel_um > RS6_TRAVEL_MAX_UM) ? RS6_TRAVEL_MAX_UM : travel_um;
    st->travel_um = clamped;

    const uint16_t top_dz = (cfg->top_deadzone_um > 0U) ? cfg->top_deadzone_um : 100U;
    const uint16_t bot_dz = cfg->bottom_deadzone_um;
    const uint16_t bot_limit = (RS6_TRAVEL_MAX_UM > bot_dz) ? (uint16_t)(RS6_TRAVEL_MAX_UM - bot_dz) : RS6_TRAVEL_MAX_UM;
    const uint8_t confirm_req = (cfg->release_confirm_scans > 0U) ? cfg->release_confirm_scans : 1U;

    /* Clamp effective travel inside bottom deadzone so stem wobble at bottom-out
     * never triggers a false release while holding a key down. */
    const uint16_t eff_travel = (st->pressed && bot_dz > 0U && clamped >= bot_limit) ? bot_limit : clamped;

    if (!cfg->rt_enabled) {
        const uint16_t hyst = 100U;
        const uint16_t rel_pt = (cfg->actuation_um > hyst) ? (uint16_t)(cfg->actuation_um - hyst) : 0U;
        if (!st->pressed && eff_travel >= cfg->actuation_um) {
            st->pressed = 1U;
            st->release_streak = 0U;
        } else if (st->pressed && eff_travel <= rel_pt) {
            if (++st->release_streak >= confirm_req) {
                st->pressed = 0U;
                st->release_streak = 0U;
            }
        } else {
            st->release_streak = 0U;
        }
        st->extrema_um = eff_travel;
        return st->pressed != 0U;
    }

    if (!st->pressed) {
        st->release_streak = 0U;
        /* Ignore micro-motion inside top deadzone */
        if (eff_travel <= top_dz) {
            st->extrema_um = eff_travel;
            return false;
        }
        if (eff_travel < st->extrema_um) {
            st->extrema_um = eff_travel;
        }
        if (eff_travel >= cfg->actuation_um &&
            (uint32_t)(eff_travel - st->extrema_um) >= cfg->rt_press_um) {
            st->pressed = 1U;
            st->extrema_um = eff_travel;
        }
        return st->pressed != 0U;
    }

    /* Pressed state: track highest travel peak */
    if (eff_travel > st->extrema_um) {
        st->extrema_um = eff_travel;
    }

    /* Determine top reset boundary:
     * - Continuous RT: stays active all the way up to top_dz
     * - Standard RT: adds 80um hysteresis below actuation_um to prevent edge chatter */
    const uint16_t top_reset = cfg->continuous_rt
                                   ? top_dz
                                   : ((cfg->actuation_um > 80U) ? (uint16_t)(cfg->actuation_um - 80U) : 0U);

    const bool below_reset = (eff_travel <= top_reset);
    const bool rt_lifted = (eff_travel < bot_limit || bot_dz == 0U) &&
                           (st->extrema_um > eff_travel) &&
                           ((uint32_t)(st->extrema_um - eff_travel) >= cfg->rt_release_um);

    if (below_reset || rt_lifted) {
        if (++st->release_streak >= confirm_req) {
            st->pressed = 0U;
            st->release_streak = 0U;
            st->extrema_um = eff_travel;
        }
    } else {
        st->release_streak = 0U;
    }
    return st->pressed != 0U;
}
