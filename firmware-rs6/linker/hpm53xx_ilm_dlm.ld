/* HPMicro HPM53xx ILM/DLM Linker Script (verified from RS6 binary)
 * Code/rodata loaded to ILM @ 0x00000000; mtvec @ 0x00000700
 * Stack top @ 0x000A0000 (128 KB DLM @ 0x00080000..0x000A0000)
 */
ENTRY(_start)

MEMORY
{
    ILM (rx)  : ORIGIN = 0x00000000, LENGTH = 128K
    DLM (rwx) : ORIGIN = 0x00080000, LENGTH = 128K
    XPI (rx)  : ORIGIN = 0x80000000, LENGTH = 1024K
}

SECTIONS
{
    .text.init : {
        KEEP(*(.text.init))
    } > ILM

    . = ALIGN(0x100);
    . = MAX(., 0x00000700);
    .text.trap : {
        KEEP(*(.text.trap))
    } > ILM

    .text : {
        *(.text .text.*)
        *(.rodata .rodata.*)
    } > ILM

    .data : ALIGN(4) {
        __data_start__ = .;
        *(.data .data.*)
        __global_pointer$ = . + 0x800;
        *(.sdata .sdata.*)
        __data_end__ = .;
    } > DLM AT > ILM
    __data_load__ = LOADADDR(.data);

    .bss (NOLOAD) : ALIGN(4) {
        __bss_start__ = .;
        *(.sbss .sbss.*)
        *(.bss .bss.*)
        *(COMMON)
        __bss_end__ = .;
    } > DLM

    __stack_top = ORIGIN(DLM) + LENGTH(DLM); /* 0x000A0000 */
}
