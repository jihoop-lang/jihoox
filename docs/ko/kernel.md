# Jihoox가 Jihoop을 실행하는 과정

[English](../kernel.md) · [부팅](boot.md) · [멀티코어](smp.md) · [메모리](memory.md) · [파일](files.md)

`jihoox.kernel_check()`를 입력하면 어떤 일이 일어나는지 따라가 봅시다. 호스트에서 `-O3`로
빌드했다면 [init 스레드](../../src/kernel/init.jhp)가 다음 인수로 게스트
컴파일러를 시작합니다.

```text
/bin/jihoop build --offline -O3 --target x86_64-uefi /src/main.jhp -o /rebuilt.efi
```

커널은 RAM 파일 시스템에서 컴파일러를 불러오고 인수와 환경 변수를
전달한 뒤 사용자 모드에서 실행합니다. 게스트는 호스트가 사용한 소스와
라이브러리를 읽고 새 EFI 파일을 RAM에 씁니다. 프로세스가 종료되면
init이 그 파일을 원본과 비교합니다. 현재 실행 중인 커널은 시스템이 종료될
때까지 그대로 유지됩니다.

`jihoox.rebuild()`은 같은 검사를 백그라운드에서 실행하고 결과를
`/background.efi`에 씁니다. `jihoox.jobs()`로 PID를 찾은 다음 `jihoox.wait(pid)`로
비교 결과를 볼 수 있습니다. [작업 관리자](../../src/kernel/jobs.jhp)는
백그라운드 커널 빌드를 한 번에 하나씩 실행합니다.

## 프롬프트에서 프로세스까지

Jihoox는 모듈형 모놀리식 커널을 사용합니다. 드라이버, 스케줄러, 메모리
관리자와 RAM 파일 시스템이 커널 주소 공간을 공유합니다.
[init](../../src/kernel/workspace.jhp)은 콘솔과 파일 서비스만 허용한
`/bin/shell`을 링 3에서 실행합니다. [셸](../../src/client/prompt.jhp)은
입력 중인 문장과 입력 기록, 저장한 선언을 관리합니다.
[자동 완성](../../src/client/commands.jhp)은 컴파일러를 실행하지 않고
가져온 모듈의 소스와 이름이 일치하는 파일 목록을 나눠 읽습니다.

[전용 호출](../../src/kernel/shell_service.jhp)은 init이 시작한 전경 셸의
코드 검사, 실행, 타입 조회와 작업 목록 읽기에 쓰입니다. `jihoox.run("/bin/shell")`로
시작한 복사본은 이 권한을 얻지 못합니다.

[작업 공간 API](sdk.md)는 `0x4a580056`으로 [연산 번호](../../src/sdk/control_abi.jhp)와
필요한 인자를 보냅니다. 부팅 셸과, 현재 식을 평가하도록 init이 실행하고
이미지를 한 번 교체한 단일 스레드 전경 프로세스만 사용할 수 있습니다.
[요청 처리기](../../src/kernel/channel.jhp)는 호출자를 재우기 전에 인자 개수,
길이와 메모리 범위를 확인한 뒤 값을 복사합니다. 따라서 `jihoox.launch`의
공백이 있는 경로나 빈 인수도 원래대로 전달됩니다. 셸의 짧은 별칭은
[사용자 공간](../../src/client/aliases.jhp)에서 같은 함수로 변환됩니다.

[시스템 정보](../../src/sdk/inventory.jhp), [그래픽](graphics.md), [메시지](link.md)와
[전용 콘솔](session.md)은 앱이 직접 사용할 수 있는 서비스입니다.
[창](window.md)의 제목, 크기와 갱신 영역은 앱과 부모가 처리합니다.
JWC가 창 배치와 포커스를 관리하므로 커널은 데스크톱을 설치하지 않아도
같은 방식으로 부팅합니다.

[세션 코드](../../src/ui/session.jhp)는 `std.repl`로 기존 선언과 새 코드를
합칩니다. 게스트의 `jihoop repl --check`가 0을 반환하면 선언을 추가하고
3이면 `jihoop eval`로 식을 실행합니다. 오류가 있으면 기존 세션이 남습니다.
컴파일러는 버퍼의 끝에서 EOF를 받습니다. 실행 파일을 교체하면 표준 입력은
다시 [터미널](../../src/kernel/terminal.jhp)에 연결됩니다.

[편집기](editor.md)는 `/bin/edit`라는 독립 프로세스입니다. 편집기가
비정상 종료돼도 셸의 선언은 남습니다. 셸이 비정상 종료되면 init은
`/bin/shell` 파일이 바뀌었어도 부팅 당시의 원본으로 새 세션을 시작합니다.
RAM 파일과 백그라운드 작업은 유지됩니다. 셸이 시작 단계에서 두 번 연속
종료되면 `recovery>`에서 `:jobs`, `:disk`, `:sync`, `:retry`, `:shutdown`을
사용할 수 있습니다. QEMU에서 두 프로그램의 장애 복구를 확인하려면
`jihoop test --offline -O3 interactive/isolation interactive/shell`을 실행하세요.

## EFI 진입부터 스케줄링까지

[진입점](../../src/main.jhp), [UEFI 어댑터](../../src/boot/uefi.jhp),
커널은 한 실행 파일에 들어갑니다. 마지막
[펌웨어 호출](https://uefi.org/specs/UEFI/2.10/07_Services_Boot_Services.html)이
성공하면 커널이 메모리 맵, 부팅 아카이브와 화면 정보를 넘겨받습니다.
[초기화 코드](../../src/kernel/start.jhp)가 인터럽트를 막고 COM1을 초기화한
뒤 프레임 관리 표를 만들고 새 스택으로 이동합니다. 이어서 자체 페이지
테이블과 GDT, TSS, IDT를 설치합니다. 외부 인터럽트를 켜기 전에 소프트웨어
인터럽트로 복귀 경로를 검사합니다.

[인터럽트 초기화 코드](../../src/arch/x86_64/pic.jhp)는 100Hz 타이머에
벡터 32를, PS/2 키보드에 벡터 33을 할당합니다. 커널은 `hlt`로 대기하기 전에
정해진 시간과 반복 횟수 안에 타이머 인터럽트가 두 번 들어오는지 확인합니다.
먼저 IRQ0에 연결된 PIT를 사용해 봅니다. 실패하면 IRQ0만 차단하고 키보드용
IRQ1은 열어 둔 채 부팅 CPU의 로컬 APIC 타이머를 시도합니다.

로더는 부트 서비스를 종료하기 전에 펌웨어에 10밀리초 대기를 요청하고
그 전후로 타임스탬프 카운터를 읽습니다. 커널은 이 증가량을 기준으로
[APIC 타이머 주기](../../src/arch/x86_64/timer.jhp)를 계산합니다.
펌웨어에서 설정한 모드에 따라 `0xfee00000`에 있는 xAPIC 레지스터 페이지나
x2APIC 레지스터를 사용합니다. QEMU에서 이 경로를 시험하려면
`jihoop build boot --offline -O3` 뒤에 `-- -machine pit=off`를 붙이고
`[ok] Local APIC timer`가 표시되는지 확인하세요. 두 타이머 모두 인터럽트를
전달하지 못하면 커널은 `No timer interrupt`를 출력하고 정지합니다.

[멀티코어 초기화 코드](smp.md)가 추가 CPU마다 독립 타이머를 설정합니다.
모든 CPU가 하나의 [라운드 로빈 큐](../../src/kernel/schedule.jhp)에서
사용자 스레드를 고릅니다. [실행 전환 코드](../../src/kernel/dispatch.jhp)가
레지스터를 저장한 뒤에야 다른 CPU가 그 스레드를 맡을 수 있습니다. 사용자
코드로 돌아가거나 유휴 상태로 들어가기 전에 커널 잠금을 풉니다. init과
입력 스레드는 CPU 0에서만 실행합니다. CPU 0의 타이머가 울릴 때마다
시간을 갱신하고 입력 스레드를 깨워 [xHCI 이벤트 링](usb.md)과 COM1을
읽습니다. PS/2 인터럽트도 변환한 문자를 같은 큐에 넣습니다.

프로세스 16개와 사용자 스레드 총 32개를 관리합니다. 읽기, 폴링, 자식
종료 대기로 잠든 스레드는 레지스터 프레임과 대기 조건, 필요한 경우
마감 시각을 보관합니다. 재개할 때 커널은 사용자 메모리를 다시 확인합니다.
다른 CPU가 중간까지 실행한 커널 코드를 이어서 실행할 필요가 없습니다.
키보드 입력은 포그라운드 작업만 받습니다. 백그라운드 작업은 자식들과
함께 작업당 16KiB의 [출력 버퍼](../../src/process/output.jhp)를 씁니다.
버퍼가 차면 이후 출력은 버리고 잘렸다고 표시합니다.
[작업 관리](workspace.md#백그라운드에서-작업-실행하기)를 참고하세요.

[어셈블리 진입 코드](../../src/arch/x86_64/trap.jhp)는 일반 레지스터와
x87, SSE 상태를 저장한 뒤 Jihoop 함수를 호출합니다. 링 3에서 발생한
하드웨어 인터럽트는 TSS에 지정한 스택으로 전환합니다. 시스템 호출 진입
코드는 사용자 스택 포인터를 커널 전용 페이지에 저장하고 스택을 바꾼 뒤
복귀 프레임을 만듭니다. 두 경로와 자발적 실행권 양보 모두 선택된 프레임을
`iretq`로 복원합니다. 이중 폴트에는 별도 스택을 사용합니다. 명령어와
디스크립터 형식은 [Intel 아키텍처 매뉴얼](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html)을
참고하세요.

## 이더넷 상태

다른 CPU를 시작하기 전에 [PCI 검색 코드](../../src/arch/x86_64/pci_config.jhp)가
한 번의 탐색으로 xHCI 컨트롤러, Realtek 이더넷 후보와 [그래픽 장치](gpu.md)를
각각 최대 8개까지 찾습니다.
[RTL8125B 드라이버](../../src/drivers/rtl8125.jhp)는 지원하는 첫 장치를 사용합니다.
PCI ID가 `10ec:8125`, 리비전이 `05`인 타입 0 이더넷 장치가 대상입니다.
펌웨어가 메모리 접근을 켜고 프리페치가 불가능한 64비트 BAR2를 할당한
경우에만 첫 두 페이지를 캐시 없이 매핑합니다. TxConfig에서 칩 ID를 확인한
뒤 MAC 주소를 읽습니다. XID 마스크와 백업 MAC 위치 `0x19e0`은
[Linux r8169](https://github.com/torvalds/linux/blob/master/drivers/net/ethernet/realtek/r8169_main.c)를
따릅니다. 백업 주소가 유효하지 않으면 오프셋 0에서 현재 주소를 읽습니다.

부팅 시점과 `jihoox.network()`, `jihoox.system()`을 실행할 때마다 오프셋 `0x6c`에서
16비트 PHY 상태를 한 번 읽습니다. `jihoox.log()`는 장치에 접근하지 않고 부팅 당시
기록을 보여 줍니다. [레지스터 해석 코드](../../src/drivers/rtl8125/registers.jhp)는
[OpenBSD rge의 비트 정의](https://github.com/openbsd/src/blob/master/sys/dev/pci/if_rgereg.h)를
따릅니다. 속도 비트가 남아 있어도 링크 비트가 꺼져 있으면 `link down`으로 표시합니다.

케이블을 연결하고 부팅 셸에서 `jihoox.link_up()`을 실행하세요. 이미 연결돼 있으면
레지스터에 쓰지 않습니다. 유휴 장치의 링크가 내려가 있으면
[PHY 코드](../../src/drivers/rtl8125/phy.jhp)가 `0x6f`에서 1바이트만 읽고 써서
PLL 전원 비트 두 개를 켭니다. 이어서 `0xb8`의 32비트 간접 접근 포트로
PHY를 깨우고 최대 200밀리초 동안 상태 3을 기다립니다. 기존에 설정된 지원
속도를 유지한 채 자동 협상을 다시 시작합니다.
[OpenBSD 전원 제어 순서](https://github.com/openbsd/src/blob/master/sys/dev/pci/if_rge.c)와
[Linux MII 정의](https://github.com/torvalds/linux/blob/master/include/uapi/linux/mii.h)를
참고하세요. init은 최대 6초간 링크를 확인하며, 확인 사이에 잠들어 입력
스레드와 사용자 작업이 계속 실행될 수 있습니다. 링크 신호가 잡히면 MII 상태를
두 번 읽습니다. 첫 번째 읽기로 이전 끊김 기록을 지우고 두 번째 값에서 연결과
협상 완료를 모두 확인합니다. 시간이 초과되면 케이블과 상대 장치를 확인한 뒤
`jihoox.network()`로 다시 조회하세요.

| QEMU/KVM에 VFIO로 RTL8125BG를 연결한 실험 | 관측 결과 |
| --- | --- |
| 부팅 직후와 `jihoox.network()` | `link down`, PHY `0x0008` |
| 첫 번째 `jihoox.link_up()` | 약 3초 뒤 100 Mbps 전이중, PHY `0x00eb` |
| 두 번째 `jihoox.link_up()` | 기존 링크 유지, 추가 레지스터 쓰기 없음 |

링크 테스트는 PCI 설정, MAC 송수신 엔진, DMA와 인터럽트를 변경하지 않습니다.
이더넷 프레임을 주고받거나 IP 주소를 할당하지 않습니다. 실물 장치 없이
동작과 시간 초과를 검사하려면
`jihoop test --offline -O3 rtl8125 scheduler/init_sleep workspace/link`를 실행하세요.

## 주소 공간

[페이지 테이블](../../src/memory/paging.jhp)은 4단계입니다. 각 프로세스는
커널 매핑을 공유하며 사용자 페이지와 해당 페이지 테이블을 소유합니다.
커널은 PE 섹션 표를 읽고 코드와 데이터에 각각 권한을 설정합니다.
CR0 쓰기 보호와 실행 금지 비트를 사용합니다.

| 가상 주소 범위, 끝 주소 제외 | 용도 |
| --- | --- |
| 4MiB부터 16MiB까지 | 사용자 실행 파일 세그먼트. 하위 4MiB는 매핑하지 않습니다. |
| 16MiB부터 4GiB까지 | 커널 전용 항등 매핑. 2MiB 페이지를 쓰고 커널 이미지 주변은 4KiB 페이지로 나눕니다. |
| 4GiB부터 64GiB까지 | 펌웨어가 올린 PE 섹션만 커널 전용으로 항등 매핑합니다. |
| 64GiB부터 80GiB까지 | 프로세스 전용 익명 매핑. 분리된 구간을 최대 128개 관리합니다. |
| `0x7fffff000000` 바로 아래 16MiB | 사용자 스택. 가장 높은 페이지에 초기 스택과 문자열이 있습니다. |
| 주소 공간 끝에서 3GiB 아래부터 2GiB 아래까지 | 커널 전용 PCI 레지스터 매핑입니다. |
| 주소 공간 끝에서 2GiB 아래부터 1GiB 아래까지 | 커널 전용 프레임버퍼 매핑입니다. |
| 주소 공간의 마지막 4KiB | 현재 CPU가 사용하는 커널 진입 주소와 스택 정보입니다. |

[가상 메모리 할당기](../../src/memory/regions.jhp)는 가장 낮은 주소의 빈
구간을 선택하고 이웃한 예약 영역을 합칩니다. 사용자 스택이나 예약된 익명
영역에서 아직 매핑하지 않은 페이지에 접근하면 초기값이 0인 프레임을
할당합니다. 시스템 호출에서 처음 접근하는 페이지도 같은 방식으로
처리합니다. 사용자 버퍼를 복사하기 전에 전체 구간과 각 페이지를 검사하고,
쓰기 대상은 쓰기 권한도 확인합니다. [증명](memory.md)은 구간 계산을
다룹니다. 페이지 테이블 내용과 실제 접근 권한은 실행 중에 검사합니다.

## 사용자 프로그램 ABI

호스트에서 `jihoop build --offline --target jihoox program.jhp -o program`으로
빌드할 수 있습니다. 게스트 컴파일러의 기본 대상은 `x86_64-jihoox`입니다.
[JX64 문서](jx.md)에 실행 형식과 서비스 목록, 시작 시 전달하는 `Launch`
레코드가 나옵니다. 프롬프트에서 `jihoox.describe("/hello")`로 프로그램이 사용하는
인터페이스를 볼 수 있습니다.

[시스템 호출 처리기](../../src/kernel/syscalls.jhp)는 RAX에서 연산 번호를,
RDI, RSI, RDX, R10, R8, R9에서 인자를 읽습니다. JX64 연산 번호는
`0x4a580000`부터 시작합니다. 커널은 대기 후 재시도를 포함해 매번
서비스 집합을 확인합니다. 필요한 서비스가 빠지면 `-13`, 알 수 없는
연산이면 `-38`을 반환합니다.

| 인터페이스 | JX64에서의 동작 |
| --- | --- |
| `std.file`, `std.directory`, `std.terminal` | [RAM 파일, 메타데이터 레코드, 콘솔 모드와 폴링](files.md)을 지원합니다. |
| `std.time` | `clock`은 나노초를 반환합니다. CPU 0이 시계를 100Hz로 갱신합니다. 실제 시각은 [UEFI 시계](../../src/boot/clock.jhp)에서 읽은 값을 기준으로 하고, 읽지 못했으면 `-61`을 반환합니다. 양수인 대기 시간은 타이머 주기 단위로 올림합니다. |
| `std.thread` | 작업 스레드는 스택과 스레드 ID를 담을 공간을 넘깁니다. 종료할 때 ID를 0으로 바꾸고 대기자를 깨웁니다. 현재 CPU 번호와 CPU 수를 직접 반환합니다. |
| `std.process`, `std.task` | `spawn(&Start)`는 경로와 인자, 작업 디렉터리, 스트림을 빌립니다. `wait(job, &Exit, ms)`는 결과를 회수하면 1, 실행 중이면 0을 반환합니다. 대기 시간이 음수면 계속 기다립니다. 작업 취소 시 강제 종료와 그룹 여부를 각각 지정합니다. |
| [`jihoox.link`](link.md) | 부모가 직접 생성한 자식에게 첫 메시지를 보내면 연결이 열립니다. 방향별로 최대 64KiB 패킷 한 개를 보관합니다. |
| `std.arena`와 스레드 스택 | `reserve(bytes)`로 실행할 수 없는 전용 메모리를 예약합니다. 권한을 바꾸거나 페이지를 해제하기 전에 [다른 CPU가 해당 매핑의 사용을 멈춥니다](smp.md). |

[ELF 호환 로더](../../src/process/elf.jhp)는 리틀 엔디언 x86-64 정적 실행
파일도 받습니다. 각 세그먼트의 읽기 권한과 페이지 분리, 파일과 가상 주소의
페이지 내 위치, 실행 가능한 파일 영역에 있는 진입점을 확인합니다. 실행 가능한
스택이나 쓰기 가능한 코드, 인터프리터 요청은 거부합니다. 이 경로에서만
기존 `argc`, `argv`, `envp`와 보조 벡터를 구성하고
[Linux 호출을 변환](../../src/process/compat.jhp)합니다. ELF를 실행하려면
이미지 교체 시에도 모든 서비스가 필요합니다.

[자식 생성 코드](../../src/process/user.jhp)는 인수, 환경 변수, 파일, 실행
이미지와 초기 스택을 확인한 뒤 PID를 공개합니다. 자식마다 주소 공간이
있습니다. 한 프로세스 안의 스레드는 주소 공간과 열린 파일을 공유합니다.
[정리 코드](../../src/kernel/lifecycle.jhp)는 부모가 종료될 때 남은 자손을
종료하고 실행 중인 모든 스레드가 해당 페이지 테이블을 벗어날 때까지
기다립니다. 자식의 종료 상태는 부모가 읽을 때까지 보관합니다.

`jihoop run`과 `jihoop eval`은 메모리 파일에 실행 이미지를 씁니다.
[로더](../../src/process/loader.jhp)는 기존 프로그램이 넘긴 인수로 비활성
주소 공간을 준비하고 검사가 끝난 뒤 `replace(fd, &Arguments)`로
실행 이미지를 교체합니다. 스레드가 여러 개인 프로세스에는 `-EBUSY`를
반환합니다. 다른 프로그램이 없는 상태에서 시작한 포그라운드 프로그램이
종료되면 init이 남은 프레임 수가 실행 직전과 같은지 확인합니다. 복구할 수 없는 사용자 예외가
발생하면 해당 작업을 상태 코드 `128 + 벡터 번호`로 종료합니다. 커널 예외가
발생하면 벡터와 명령 포인터를 출력하고 정지합니다.

## 안전한 종료

셸과 `recovery>`는 같은 [종료 코드](../../src/kernel/shutdown.jhp)를 사용합니다.
먼저 `/work`를 저장하세요. 셸에서는 `jihoox.sync()`를, `recovery>`에서는
`:sync`를 입력합니다. 확인 질문이 뜰 때 디스크와
일치하던 `/work`를 작업이 그사이에 변경하면 종료를 취소합니다. Enter만
누르거나 Esc를 누른 경우와 ACPI 준비에 실패한 경우에도 작업은 계속 실행됩니다.

확인 후 init은 백그라운드 작업과 그 자손을 중단합니다. 모든 CPU가 해당
프로세스의 페이지 테이블을 벗어난 뒤 커널이 열린 파일을 닫고 메모리를
회수합니다. 명령을 보낸 셸은 대기 상태로 남습니다. init은 커널 잠금을
유지하면서 디스크에 이미 보낸 쓰기를 완료하고 디스크 큐와 USB 컨트롤러를
정지한 뒤 GPU 자원을 해제합니다. 이때 RAM의 변경 사항을 저장하거나 복구한
세대를 다시 쓰지 않습니다.

드라이버는 사용 중인 장치에 따라 [NVMe 종료 상태](https://nvmexpress.org/wp-content/uploads/NVM-Express-Base-Specification-2.0e-2024.07.29-Ratified.pdf#page=131),
[VirtIO 초기화 완료](https://docs.oasis-open.org/virtio/virtio/v1.4/virtio-v1.4.pdf#page=28),
[xHCI 정지 상태](https://cdrdv2-public.intel.com/625472/625472_xHCI_Rev1_2b.pdf#page=360)를
확인합니다. 응답 대기 시간이 지나도 DMA 버퍼를 다른 용도로 사용하지 않습니다.

필수 단계에 실패하면 원인을 알리고 ACPI S5 요청을 보내지 않습니다.
디스크 입출력에 실패하면 이 세션에서는 저장과 전원 종료를 막습니다.
장치 정지 응답만 늦은 경우에는 닫은 큐를 재사용하지 않고 정지 여부를 다시
확인할 수 있습니다. S5 요청 후에도 전원이 켜져 있으면 컨트롤러를 초기화한 뒤
USB 입력과 작업 디스크의 재연결을 시도합니다. RAM 파일과 셸 선언은 남습니다.
중단한 작업과 그 출력은 사라지고 보조 VirtIO GPU는 재부팅할 때까지 정지합니다.

`jihoop test --offline -O3 interactive/shutdown interactive/recovery_shutdown`을
실행하세요. 첫 검사는 두 종류의 작업 디스크와 CPU 4개로 동시 쓰기, 파일 핸들
정리, NVMe 응답 지연과 복구를 확인합니다. 두 번째 검사는 CPU 1개에서 셸을
시작하지 못했을 때 종료를 취소하거나 확인할 수 있는지 점검합니다.

## 동작 확인하기

```sh
jihoop test --offline -O3 jx elf/reject regions/capacity input/round_robin
jihoop test --offline -O3 scheduler terminal guest/compiler guest/smp
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/jobs interactive/disk interactive/usb interactive/usb_serial
```

[게스트 테스트](../../tests/cases/guest.jhp)는 일반 볼륨과 같은 커널로
부팅합니다. 테스트 모드는 [요구 페이징](../../root/examples/memory.jhp),
[작업 스레드](../../root/examples/parallel.jhp), [공유 페이지 재사용](../../root/examples/remap.jhp),
[자식 프로세스](../../root/examples/processes.jhp)를 확인합니다.
이어서 링 3에서 의도적으로 잘못된 명령어를 실행합니다. 예외에서 복구한
뒤 식을 계산하고 다시 빌드한 EFI의 바이트를 비교합니다. 성공하면 QEMU
디버그 종료 장치에 16을 쓰고 호스트는 종료 코드 33을 확인합니다.
[대화형 테스트](../../tests/cases/interactive.jhp)는 COM1 출력을 읽습니다.
FAT 디스크 테스트는 PS/2와 USB 키보드로 입력 편집, 컴파일 오류 후
복구와 표준 입력을 확인합니다. 키보드 없이 USB에서 부팅해 시리얼로 선언 유지와
편집기도 검사합니다. 작업 테스트는 재빌드 중 함수 자동완성, 입력 대기 작업의
포그라운드 전환, 대기 취소, 원시 키 입력과 무한 루프 중단을 확인합니다.
모든 대화형 테스트는 `:shutdown`을 확인한 후 ACPI로 QEMU가
종료될 때까지 기다립니다.

`jihoox.kernel_check()` 결과에는 빌드 중 시스템 호출 횟수, 처음 접근할 때 할당한 누적
페이지 수, 동시에 사용한 사용자 코드와 데이터의 최대 크기(KiB), 입력
스레드의 폴링 횟수가 표시됩니다. 해제된 페이지도 누적값에 포함되므로
최대 동시 사용량보다 클 수 있습니다. 현재 물리 메모리 상태는 `jihoox.system()`으로
확인합니다.
