/* RISC-V RV32IMAFDC startup matching HPM53xx ILM/DLM layout */
    .section .text.init, "ax"
    .global _start
_start:
    .option push
    .option norelax
    la gp, __global_pointer$
    .option pop
    la sp, __stack_top

    csrw mstatus, zero
    csrw mcause, zero

    /* Enable FPU (mstatus.FS = 0b11 -> 0x6000) */
    li t0, 0x6000
    csrrs zero, mstatus, t0
    fscsr zero

    /* Copy .data from ILM to DLM */
    la t0, __data_load__
    la t1, __data_start__
    la t2, __data_end__
1:
    bgeu t1, t2, 2f
    lw t3, 0(t0)
    sw t3, 0(t1)
    addi t0, t0, 4
    addi t1, t1, 4
    j 1b
2:
    /* Zero .bss */
    la t1, __bss_start__
    la t2, __bss_end__
3:
    bgeu t1, t2, 4f
    sw zero, 0(t1)
    addi t1, t1, 4
    j 3b
4:
    la t0, _trap_handler
    csrw mtvec, t0
    call main
5:
    wfi
    j 5b

    .section .text.trap, "ax"
    .align 4
    .global _trap_handler
_trap_handler:
    mret
