---
issue: 1
date: 2026-12-01
question: "How does an uncontended pthread_mutex_lock avoid the kernel?"
source: "GIOS P2L2 Threads and Concurrency"
tags: [futex, threads]
k8s_bridge: false
verify: |
  gcc -pthread mtx.c -o mtx && strace -f -c -e trace=futex ./mtx 1
---

A glibc mutex is a 32-bit integer in your own memory, and the kernel never hears about it unless two threads collide. `pthread_mutex_lock` first tries an atomic compare-and-swap from 0 (unlocked) to 1 (locked); on x86 that is one `lock cmpxchg` instruction, made atomic across cores by the cache-coherence protocol. If it succeeds you own the lock and no syscall happened. Only when the swap fails does the thread mark the word 2 (locked, with waiters) and call `futex(FUTEX_WAIT)`, which sleeps it *only if* the word still holds 2, closing the race between checking and sleeping. Unlock mirrors this: an atomic exchange back to 0, plus `futex(FUTEX_WAKE)` only if the old value said someone was waiting. So a mutex costs in proportion to contention, not use. Run the helper with one thread and a million lock/unlock pairs make a single futex call (that one is `pthread_join`); run `./mtx 4` and they number in the tens of thousands.

```c
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

static pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;
static long counter;

static void *work(void *arg) {
    for (int i = 0; i < 1000000; i++) {
        pthread_mutex_lock(&m);
        counter++;
        pthread_mutex_unlock(&m);
    }
    return arg;
}

int main(int argc, char **argv) {
    int n = argc > 1 ? atoi(argv[1]) : 1;
    pthread_t t[64];
    if (n < 1 || n > 64) n = 1;
    for (int i = 0; i < n; i++) pthread_create(&t[i], NULL, work, NULL);
    for (int i = 0; i < n; i++) pthread_join(t[i], NULL);
    printf("%d thread(s), %ld lock/unlock pairs\n", n, counter);
    return 0;
}
```
