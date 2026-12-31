# 여러 CPU에서 Jihoop 실행하기

[English](../smp.md) · [부팅](boot.md) · [커널](kernel.md) · [병렬 실행 예제](../../root/examples/parallel.jhp)

[QEMU 부팅 타깃](../../tools/media.jhp)의 기본 가상 CPU 수는 두 개입니다.
CPU 네 개로 시리얼 콘솔을 쓰려면 Jihoox 저장소에서 다음 명령을 실행하세요.

```sh
jihoop build boot --offline -O3 -- -smp 4 -display none
```

부팅 로그에 `[ok] Online CPUs   4`가 있는지 확인하세요. 프롬프트에서
게스트 컴파일러로 커널을 다시 빌드하는 동안 병렬 실행 예제를 돌려 봅니다.

```jihoop
let build = kernel.rebuild()
jihoox.run("/examples/parallel.jhp")
jihoox.system()
jihoox.jobs()
build.wait().code
```

마지막 줄은 커널 빌드가 끝날 때까지 기다립니다. 결과가 `0`이면 새 커널이
부팅한 EFI 이미지와 바이트 단위로 일치합니다. `jihoox.system()`은 CPU별
사용자 태스크 전환 횟수를, `jihoox.jobs()`는 각 작업이 마지막으로 실행된
CPU를 보여 줍니다.

[예제](../../root/examples/parallel.jhp)를 한 번 실행했을 때의 출력입니다.

```text
Clock advanced
Parallel OK on 4 CPUs, mask 15, count 512
```

스레드 여덟 개가 공유 페이지 64개에 각각 한 바이트씩 씁니다. 모든 스레드가
준비된 뒤 쓰기를 시작합니다. 각 스레드는 쓰기를 할 때마다 실행 중인 CPU를
기록하고 주기적으로 잠듭니다. 메인 스레드는 모두 종료할 때까지 기다린 뒤
512바이트를 검사합니다. `std.thread.cpu_count()`는 가동 중인 논리 CPU 수를
반환합니다. 마스크의 *n*번째 비트가 1이면 `std.thread.current_cpu()`가
*n*을 반환한 적이 있다는 뜻입니다. 스케줄링에 따라 실행할 때마다 마스크가
달라질 수 있습니다. 여러 CPU가 있으면 적어도 두 개를 사용했는지 검사합니다.
`-smp 1`에서는 CPU 하나에서 타이머 선점으로 스레드들이 번갈아 동작합니다.
펌웨어에서 현재 시각을 읽지 못하면 `No wall clock`을 출력하고 단조 시계와
대기 동작을 검사합니다.

## CPU를 가동하는 과정

1. [로더](../../src/boot/uefi.jhp)는 부트 서비스를 종료하기 전에 640 KiB
   아래에 4 KiB 페이지 하나를 요청합니다. CPU 0은 펌웨어 매핑이 남아 있을 때
   [ACPI MADT](https://uefi.org/specs/ACPI/6.5/05_ACPI_Software_Programming_Model.html)를
   읽습니다. [파서](../../src/drivers/acpi.jhp)는 활성화된 로컬 APIC 또는
   x2APIC ID를 CPU 0을 포함해 최대 여덟 개까지 받습니다. 이 준비를 할 수
   없으면 CPU 0만으로도 부팅할 수 있습니다.
2. 장치 매핑이 끝나면 CPU 0은 다른 CPU에 하나씩 INIT과 두 번의 시작
   인터럽트(SIPI)를 보냅니다. [시작 코드](../../src/arch/x86_64/trampoline.jhp)가
   보호 모드에 진입한 뒤 임시 페이지 테이블을 사용해 롱 모드로 전환합니다.
   하위 메모리의 시작 페이지는 이 임시 매핑에서만 실행할 수 있습니다.
   다중 프로세서 초기화 절차는
   [인텔 시스템 프로그래밍 설명서](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html)를
   참고하세요.
3. 각 CPU가 GDT, IDT, TSS, 커널 스택과 이중 결함 처리 스택을 갖추고
   [인터럽트와 시스템 호출](../../src/arch/x86_64/trap.jhp)을 설정합니다.
   추가 CPU는 각자 보정한 [로컬 APIC 타이머](../../src/arch/x86_64/pic.jhp)의
   인터럽트를 두 번 받아야 스케줄러에 참여합니다. CPU 0이 100 Hz 주기로
   시간을 갱신하고 키보드와 시리얼 입력을 담당합니다.
4. 정해진 시간 안에 CPU가 응답하지 않으면 [초기화 코드](../../src/arch/x86_64/smp.jhp)는
   추가 CPU 가동을 멈춥니다. 해당 CPU가 늦게 시작하더라도 안전하도록
   스택과 임시 페이지 테이블, 시작 데이터를 예약해 둡니다. 이미 가동 중인
   CPU는 계속 동작합니다. 종료할 때까지 CPU 구성은 바뀌지 않습니다.

## 작업과 메모리 공유하기

[스케줄러](../../src/kernel/schedule.jhp)는 하나의 큐에서 라운드 로빈 방식으로
실행할 사용자 스레드를 고릅니다. 스레드가 다시 실행될 때는 CPU가 달라질 수
있습니다. 초기화와 입력 스레드는 CPU 0에서만 실행합니다. 사용자 코드는 병렬로
실행됩니다. 시스템 호출 처리나 실행 큐 변경 같은 커널 작업은
[스핀 락](../../src/arch/x86_64/spin.jhp)으로 한 번에 하나씩 처리합니다.
커널에서 대부분의 시간을 쓰는 작업에서는 이 방식이 처리량을 제한합니다.

같은 프로세스를 실행하는 CPU들은 [사용자 페이지 테이블](memory.md)을 공유합니다.
`munmap`과 `mprotect`를 [처리하는 CPU](../../src/kernel/syscalls.jhp)는
같은 프로세스를 실행 중인 다른 CPU들이 커널에 진입할 때까지 기다립니다.
다른 CPU들은 락을 획득하기 전에 진입 사실을 알립니다. 시스템 호출 없이
계속 계산하는 스레드도 타이머가 선점합니다. 영향을 받은 각 CPU는 사용자
메모리에 다시 접근하기 전에 CR3를 다시 로드합니다. 대기 중이던 페이지
폴트는 변경된 권한으로 다시 검사합니다.

[`jihoox.run("/examples/remap.jhp")`](../../root/examples/remap.jhp)로 이 동작을
확인할 수 있습니다. 읽기 스레드 세 개가 같은 두 가상 주소에서 값의 쌍을
열여섯 번 검사합니다. 각 검사 사이에 읽기 스레드가 사용자 모드에서
기다리는 동안 쓰기 스레드는 두 페이지를 접근 금지 상태로 바꾼 뒤 교체합니다.

## 변경 사항 확인하기

```sh
jihoop test --offline -O3 smp boot/startup acpi/processors acpi/madt_bounds
jihoop test --offline -O3 physical/cpu_roots physical/startup_root physical/protection physical/sparse physical/supervisor
jihoop test --offline -O3 guest/smp
```

앞의 두 명령은 호스트에서 실행합니다. [게스트 테스트](../../tests/cases/guest.jhp)는
QEMU와 OVMF에서 CPU 네 개를 사용합니다. PIT를 꺼서 CPU 0도 로컬 APIC
타이머를 쓰게 합니다. `guest/headless`는 CPU 한 개로 검사합니다.
