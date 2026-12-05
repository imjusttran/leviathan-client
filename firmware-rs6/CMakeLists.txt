cmake_minimum_required(VERSION 3.20)
project(rs6_firmware C ASM)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)

# Target HPMicro RISC-V RV32IMAFDC (Andes D25F / HPM53xx) when cross-compiling
option(RS6_HOST_TEST "Build host unit tests instead of RISC-V ELF" OFF)

set(RS6_CORE_SRCS
    drivers/hall_rt_core.c
    drivers/ws2812_encoder.c
    services/protocol_core.c
)

if(RS6_HOST_TEST)
    add_executable(test_firmware_core tests/test_firmware_core.c ${RS6_CORE_SRCS})
    target_include_directories(test_firmware_core PRIVATE include)
    target_compile_options(test_firmware_core PRIVATE -Wall -Wextra -Werror -O2)
else()
    set(RS6_FW_SRCS
        ${RS6_CORE_SRCS}
        startup/crt0.S
        startup/main.c
        drivers/hall_scan_hw.c
        drivers/ws2812_driver.c
        services/thread_main.c
        services/thread_usb_evt.c
        services/thread_hid_kbd.c
        services/thread_hid_raw.c
        services/protocol.c
    )
    add_executable(rs6_firmware.elf ${RS6_FW_SRCS})
    target_include_directories(rs6_firmware.elf PRIVATE include)
    target_compile_options(rs6_firmware.elf PRIVATE
        -march=rv32imafdc -mabi=ilp32d -Os -ffunction-sections -fdata-sections -Wall -Wextra
    )
    target_link_options(rs6_firmware.elf PRIVATE
        -T${CMAKE_CURRENT_SOURCE_DIR}/linker/hpm53xx_ilm_dlm.ld
        -Wl,--gc-sections -nostartfiles
    )
endif()
