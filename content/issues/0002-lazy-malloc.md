---
issue: 2
date: 2026-12-02
question: "Why does malloc(1 GiB) return instantly and use almost no memory?"
source: "GIOS P3L2 Memory Management"
tags: [memory, page-faults, mmap]
k8s_bridge: true
verify: |
  gcc -O2 touch.c -o touch && ./touch 0 && ./touch 1
---

A large `malloc` does not hand you RAM; it hands you address space. Above the mmap threshold (128 KiB by default) glibc calls `mmap(MAP_PRIVATE|MAP_ANONYMOUS)`, and the kernel only records a new virtual memory area: a start, a length and permissions hung off the process's `mm_struct`. No page table entries are filled in and no physical page is allocated. The first write to each 4 KiB page traps into the kernel as a page fault; the handler sees the address lies inside a valid area, takes a zeroed physical page, installs the entry and returns, and your store retries and succeeds. That is a minor fault, with no disk involved. So resident memory grows with what you touch, not with what you asked for, and touching 1 GiB costs about 262,144 faults. The same rule explains why a container's memory climbs lazily toward its limit and why the OOM killer can strike long after an allocation succeeded: the cgroup charges pages at fault time, not at `malloc` time.

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/resource.h>

static long rss_kib(void) {
    long pages = 0, resident = 0;
    FILE *f = fopen("/proc/self/statm", "r");
    if (f) { fscanf(f, "%ld %ld", &pages, &resident); fclose(f); }
    return resident * 4;
}

static long minflt(void) {
    struct rusage ru;
    getrusage(RUSAGE_SELF, &ru);
    return ru.ru_minflt;
}

int main(int argc, char **argv) {
    int touch = argc > 1 && atoi(argv[1]);
    size_t len = 1UL << 30;
    long f0 = minflt();
    volatile char *p = malloc(len);
    if (!p) return 1;
    printf("after malloc(1 GiB): rss=%7ld KiB  minor faults=%ld\n", rss_kib(), minflt() - f0);
    if (touch) {
        for (size_t i = 0; i < len; i += 4096) p[i] = 1;
        printf("after touching:      rss=%7ld KiB  minor faults=%ld\n", rss_kib(), minflt() - f0);
    }
    free((void *)p);
    return 0;
}
```
