#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Both callers ask the kernel for the name of the file it opened. */
int main(void) {
    char name[4096];
    if (realpath("/examples/./paths.c", name) != name) return 1;
    if (strcmp(name, "/examples/paths.c")) return 2;

    char *copy = realpath("/examples/../examples/paths.c", NULL);
    if (!copy) return 3;
    int different = strcmp(name, copy);
    free(copy);
    if (different) return 4;

    errno = 0;
    if (realpath("/examples/missing-file", name) || errno != ENOENT) return 5;
    puts("C realpath found /examples/paths.c");
    return 0;
}
