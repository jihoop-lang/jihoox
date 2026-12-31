# Jihoox

[English](README.md) · [웹사이트](https://jihoop-lang.github.io/jihoox/ko/) · [작업 공간](docs/ko/workspace.md) · [멀티코어](docs/ko/smp.md) · [부팅](docs/ko/boot.md) · [USB](docs/ko/usb.md) · [커널](docs/ko/kernel.md) · [메모리](docs/ko/memory.md) · [파일](docs/ko/files.md)

Jihoox는 Jihoop으로 만든 실험용 x86-64 운영체제입니다. 부팅하면
Jihoop 프롬프트가 열립니다. `jihoox.fetch()`로 시스템 정보를 확인하고
**`jihoox.gui_ko()`**로 한글 데스크톱을 시작하세요. **Ctrl+G** 다음
**Enter**를 누르면 JWC가 Jem과 시스템 정보 옆에 Jterm을 엽니다.

[데스크톱 디스크 · 32 MiB](https://jihoop-lang.github.io/jihoox/download/jihoox-desktop.img) ·
[SHA-256](https://jihoop-lang.github.io/jihoox/download/jihoox-desktop.img.sha256) ·
[QEMU 실행과 조작법](docs/ko/desktop.md) · [Jihoox API](docs/ko/sdk.md)

![QEMU에서 부팅한 한글 JWC의 Jem, 시스템 정보와 Jterm](docs/desktop.ko.png)

`let build = kernel.rebuild()`로 커널을 다시 빌드하는 동안에도 코드를
편집하고 실행할 수 있습니다. `build.wait().code`가 0이면 새 이미지가
부팅한 커널과 바이트 단위로 일치합니다.

Jihoox는 [모듈형 모놀리식 커널](docs/ko/kernel.md)을 사용합니다.
`ExitBootServices` 이후 드라이버, 스케줄러, 메모리 관리자와 RAM 파일
시스템이 커널 주소 공간을 공유합니다. 셸, [편집기](docs/ko/editor.md),
컴파일러와 사용자 프로그램은 각각 별도의 링 3 프로세스로 실행됩니다.
최대 8개의 논리 CPU에서 사용자 스레드를 병렬로 실행할 수 있습니다.
x86-64 인라인 어셈블리를 포함한 전체 시스템을 Jihoop으로 빌드합니다.

[Jihoop 0.30.0 전환 안내](docs/ko/jihoop-0.30.md)에서 증명 검사,
소스 위치 찾기, 반복 빌드와 측정 결과를 확인하세요.

## 워크스페이스에서 부팅하기

x86-64 Linux 호스트에서 `jihoop`과 `jihoox` 저장소를 같은 디렉터리에
둡니다. Jihoop 0.30.0 이상에서 컴파일러와 라이브러리를 함께 빌드하세요.
커널은 x86-64의 바이트 단위 메모리 명령을 사용합니다. 미디어 빌더는
[welcome.jihoop](root/examples/welcome.jihoop)을 검사하고 컴파일합니다.
게스트는 JX64 서비스 마스크를 확인한 뒤 실행합니다. Jihoox 안에서
다시 빌드하고 실행하려면 `jihoox.hello()`를 쓰세요. 워크스페이스 최상위에서 실행하세요.

```sh
./jihoop/bootstrap/stage1
export PATH="$PWD/jihoop/out:$PATH"
cd jihoox
jihoop build --offline -O3
```

[부팅 미디어 빌더](docs/ko/boot.md)는 커널을 `x86_64-uefi`용으로 빌드하고
게스트 컴파일러는 `--target jihoox`로 교차 컴파일합니다. 게스트에서 실행하는
컴파일러의 기본 대상은 `x86_64-jihoox`입니다.
`out/esp/EFI/BOOT/` 아래에 `BOOTX64.EFI`와 `JIHOOX.FS`가 생깁니다.
두 파일을 함께 두세요. 실행하려면 x86-64용 QEMU와 OVMF가 필요합니다.
기본 펌웨어 경로는 `/usr/share/OVMF/OVMF_CODE_4M.fd`와
`/usr/share/OVMF/OVMF_VARS_4M.fd`입니다. 설치 위치가 다르면
`OVMF_CODE`, `OVMF_VARS`, `QEMU_SYSTEM_X86_64`로 경로를 지정합니다.
QEMU는 임시 변수 저장소와 읽기 전용 부팅 볼륨을 사용합니다.

```sh
jihoop build boot --offline -O3
```

기본 구성은 가상 CPU 2개, 메모리 512MiB, TCG입니다. CPU 4개로
터미널에서 실행하려면 `jihoop build boot --offline -O3 -- -smp 4 -display none`을
사용하세요. `-vga none`까지 추가하면 프레임버퍼 없이 부팅합니다.
`jihoop build image --offline -O3`로 Jihoop만 사용해 32MiB FAT16 디스크 이미지
`out/jihoox.img`를 만들 수 있습니다.

## 데스크톱 빌드하기

위의 컴파일러를 준비한 뒤 Jihoox 저장소에서 앱을 한 번 받아 두세요.
기본 이미지와 `jihoop build sdk --offline`은 앱을 받지 않아도 됩니다.

```sh
jihoop -C desktop fetch --locked
jihoop build gui --offline -O3
```

프롬프트에서 `jihoox.gui_ko()`를 입력하세요. `jihoox.jem_ko("/tmp/main.jhp")`로
편집기만 열거나 `jihoox.jsh_ko()`로 셸을 시작할 수 있습니다. [창 만들기](docs/ko/window.md)에서
하나의 앱을 전체 화면과 JWC 창에서 실행해 보세요. [데스크톱 안내](docs/ko/desktop.md)에
저장 방법, 단축키와 게스트에서 일곱 앱을 다시 빌드해 비교하는 과정이 있습니다.

## 다시 부팅해도 파일 유지하기

`jihoop build nvme --offline -O3`로 QEMU에 64 MiB
[NVMe 작업 디스크](docs/ko/nvme.md)를 연결하세요. `jihoox.edit("/work/main.jhp")`를 열고
**Ctrl+S**로 RAM에 저장한 뒤 **Esc**로 나와 **`jihoox.sync()`**를 입력하세요.
`jihoox.disk()`로 변경 여부를 확인할 수 있습니다. 종료 후
`jihoop build resume --offline -- --nvme`로 부팅하면 저장한 파일이 복원됩니다.
`out/`을 정리하기 전에 QEMU를 끄고 `out/nvme.img`를 백업하세요.

기본 부팅은 RAM만 사용합니다. 기존 [studio](docs/ko/studio.md) 디스크
`out/work.img`는 `jihoop build studio --offline -O3`로 계속 쓸 수 있습니다.

## USB로 PC 부팅하기

`jihoop build hardware --offline -O3`로 x86-64 UEFI 실기기 부팅을 준비합니다.
`out/hardware/EFI/BOOT/`에 생긴 두 파일을 USB의 FAT32 EFI 시스템 파티션에
있는 `EFI/BOOT/`로 복사하세요. [USB 안내](docs/ko/usb.md)에 필요한 조건과
입력 확인 방법을 정리했습니다. 이 모드는 키보드가 없어도 커널을 자동으로
다시 빌드하고 콘솔을 열어 둡니다. 빌드는 `out/`에만 파일을 만듭니다.

## 프롬프트에서 작업하기

xHCI에 직접 연결한 USB HID 부트 키보드, PS/2 또는 COM1을 사용할 수 있습니다.
`:help ko`로 한글 도움말을 열고 **Ctrl+O**로 두벌식 입력을 켜거나 끌 수 있습니다.

`jihoox>`에서 `p`를 입력하고 **Tab**을 누르면 `print`가 완성됩니다.
이어서 `(42)`를 쓰고 **Enter**를 누르세요. 다음 코드도 한 줄씩 실행해 보세요.

```jihoop
jihoox.inspect("/hello").format
let build = kernel.rebuild()
build.status()
fn twice(n) = n + n
twice(21)
build.wait().code
```

첫 줄에서 프로그램 형식 `JX64`를 볼 수 있습니다. `jihoox.`, `kernel.`이나 `build.` 뒤에서
**Tab**을 누르면 사용 가능한 이름이, `twice(` 뒤에서 누르면 매개변수가 보입니다.
마지막 줄은 커널 비교 결과를 출력하고 원본과 같으면 `0`을 반환합니다.
[작업 공간 안내](docs/ko/workspace.md)에는 Jihoox 안에서 [프로젝트](root/examples/project)를
테스트하고 빌드하는 방법도 있습니다.

![게스트에서 실행 중인 커널을 다시 빌드하고 원본과 대조한 결과](docs/boot.png)

| 프롬프트에서 실행할 명령 | 확인할 내용 |
| --- | --- |
| `jihoox.fetch()` | Jihoox 로고 옆에 [시스템 정보](docs/ko/workspace.md#시스템-정보-보기)가 표시됩니다. 글자만 복사하려면 `jihoox.fetch_plain()`을 쓰세요. |
| `jihoox.checked_ko()` | Jihoop 증명 세션을 따로 시작합니다. `:quit`으로 돌아오면 기존 선언이 그대로 남아 있습니다. |
| `jihoox.prove("/examples/jxinfo/tests/main.jihoop", "/grant")` | 게스트 안에서 [독립 검사기](docs/ko/workspace.md#증명-다시-검사하기)로 증명과 목표를 대조합니다. |
| `jihoox.debug("/examples/arguments.jhp", "/app")` | 빌드 후 `jihoox.locate("/app", "main").line`으로 [소스 위치](docs/ko/jx.md#소스-위치-찾기)를 찾습니다. |
| `jihoox.test("/examples/jxinfo")` | [JX64 서비스 상속](root/examples/jxinfo/tests/main.jihoop)에 관한 증명 두 개를 검사합니다. |
| `jihoox.run("/examples/parallel.jhp")` | 작업 스레드 8개가 512바이트를 갱신합니다. CPU 마스크로 어느 CPU에서 실행했는지 확인합니다. |
| `jihoox.run("/examples/processes.jhp")` | 자식 프로세스에 입력을 전달하고, 다른 자식의 종료 코드 42를 읽고, 제한 시간을 넘긴 자식을 종료합니다. |
| `let timer = kernel.run("/examples/counter.jhp")` | `timer.output()`으로 진행 상황을 보고 `timer.cancel()`로 중단합니다. |
| `jihoox.run("/examples/keys.jhp")` | 방향키의 입력 바이트를 확인합니다. **q**를 누르면 줄 입력으로 돌아갑니다. |

`jihoox.edit("/examples/greet.jhp")`로 파일을 열고 **Ctrl+R**을 누르세요.
`Name>`에 이름을 입력한 뒤 계속 편집할 수 있습니다. **Ctrl+S**는 RAM에
저장하고 **Esc**는 프롬프트로 돌아갑니다. `jihoox.run("/examples/greet.jhp")`으로 같은 예제를 바로 실행할 수도 있습니다.

[RTL8125B](docs/ko/kernel.md#이더넷-상태)를 인식했다면 `jihoox.network()`로 MAC 주소와
현재 이더넷 링크 상태를 확인하세요. 케이블을 연결한 뒤 `jihoox.link_up()`을 실행하면
PHY를 깨워 속도와 통신 방식을 자동으로 협상합니다. 이미 연결된 링크는
그대로 유지합니다. `jihoox.system()`은 현재 상태를, `jihoox.log()`는 부팅 당시 상태를
보여 줍니다. 아직 패킷은 송수신하지 않습니다.

`jihoox.gpu()`로 그래픽 장치와 현재 콘솔 드라이버를 확인하세요.
[RX 9060 XT에서 USB로 부팅](docs/ko/gpu.md#rx-9060-xt-직접-제어-실험하기)했다면
먼저 읽기 전용 진단인 `jihoox.gpu_probe()`를 실행하세요. 준비됐다는 메시지가 나오거나
[QEMU VirGL](docs/ko/gpu.md#linux에서-virgl-사용하기)로 부팅했다면
`jihoox.gpu_scroll(true)`으로 [스크롤과 화면 채우기 가속](docs/ko/gpu.md#콘솔-가속-사용하기)을 켭니다.
`jihoox.gpu()`는 완료한 작업 수를 보여 줍니다. `jihoox.gpu_scroll(false)`로 부팅 기본값인 CPU로 돌아갑니다.
채우기와 복사는 `jihoox.gpu_test()`로, [RX 9060 XT의 DRM 컨텍스트](docs/ko/gpu.md#qemu에서-rx-9060-xt-사용하기)는
`jihoox.gpu_sdma()`로 검사할 수 있습니다.

**전원을 끄기 전** 작업 디스크를 쓴다면 `jihoox.sync()`로 `/work`를 먼저 저장하세요.
종료할 때 자동으로 저장하지 않습니다. `jihoox.shutdown()`을 입력한 뒤 `y`와 Enter로
확인하면 백그라운드 작업을 중단하고 전원을 끕니다. Enter만 누르거나 Esc를
누르면 취소합니다. `jihoox.system()`으로 ACPI 종료 지원 여부를 확인할 수 있습니다.
[종료 준비](docs/ko/kernel.md#안전한-종료)를 마치지 못하면 원인을 알리고 세션을 유지합니다.

## 변경 사항 확인하기

```sh
jihoop test --groups
jihoop test --offline -O3 elf/image regions/holes input/scancodes
jihoop test --offline -O3 workspace editor framebuffer acpi
jihoop test --offline -O3 pci rtl8125 xhci
jihoop test --offline -O3 graphics window link session fat
jihoop test --offline -O3 pci/nvme nvme disk media/nvme interactive/nvme
jihoop test --offline -O3 guest/compiler guest/smp
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/isolation interactive/shell
jihoop test --offline -O3 interactive/checked interactive/frame_proof interactive/debug
jihoop test --offline -O3 interactive/jobs interactive/project interactive/disk interactive/usb interactive/usb_serial
```

게스트 테스트는 QEMU와 OVMF에서 페이지 재사용, 타이머 선점, 스레드,
자식 프로세스, 링 3 예외 복구와 커널 재빌드를 검사합니다. 단일 CPU와 256MiB,
CPU 2개와 그래픽 장치, PIT를 끈 CPU 4개 구성을 확인합니다.
증명을 독립적으로 확인하려면
`jihoop -C ../jihoop build jproof --offline`으로 `jproof`를 빌드하고
`jihoop ci proofs --offline`을 실행합니다. [증명 범위](docs/ko/memory.md)와
[CI 작업 목록](ci.jhp)도 참고하세요.

## 웹사이트

`jihoop build site --offline`으로 [웹사이트](site/)의 한국어판과 영어판을
`out/site/`에 만듭니다. `folio serve out/site`로 미리 볼 수 있습니다.
[Pages 워크플로](.github/workflows/pages.yml)는 `jihoop ci site --offline`을
실행해 두 언어의 페이지를 검사합니다. 게시하기 전에 같은 실행에서
[QEMU로 부팅해 확인한 디스크](.github/workflows/desktop.yml)와 검증 파일,
소스 커밋을 추가합니다. 로컬 사이트 빌드에는 QEMU가 필요하지 않습니다.

화면 사진은 [안내 문서](docs/ko/)에서 가져왔고 호숫가 그림은 ImageGen으로
만들었습니다. [Jihoop 고리와 고리 모노](https://github.com/jihoop-lang/fonts)는
[SIL Open Font License](site/assets/OFL.txt)를 따릅니다.

## 현재 범위

QEMU의 OVMF 환경에서 테스트합니다. EFI 이미지는 서명하지 않았습니다.
[스케줄러](docs/ko/smp.md)는 프로세스 최대 16개, 사용자 스레드 전체 32개를
관리합니다. 커널 작업은 하나의 잠금을 공유합니다. 백그라운드 작업은 8개까지
등록할 수 있고 각 작업의 출력을 최대 16KiB까지 보관합니다.

[JX64 로더](docs/ko/jx.md)는 프로그램 시작 시 Jihoop 문자열과 슬라이스를
전달합니다. [사용자 ABI](docs/ko/kernel.md)는 호환되는 정적 ELF도 지원합니다.
`jihoox.inspect("/hello")`로 실행 파일 형식과 요청한 서비스를 확인하세요.
`jihoox.run("/examples/jobs.jihoop")`으로 인사 프로그램의 출력을 수집하고 자식의
권한이 어떻게 제한되는지 확인할 수 있습니다.
동시 실행에는 `std.thread`, `std.process`, `std.task`를
사용하세요. 동적 링크, `fork`, 파이프와 네트워크는 지원하지 않습니다.
[NVMe 드라이버](docs/ko/nvme.md)는 QEMU의 전용 네임스페이스를 대상으로 합니다.
실기기 부팅에서는 RAM에 파일을 저장합니다. 신뢰할 수 있는 게스트 프로그램을
사용하세요. USB로 부팅한 PC에서 [RX 9060 XT의 채우기와 복사](docs/ko/gpu.md#rx-9060-xt-직접-제어-실험하기)를
검증했습니다. 자동 부팅 검사는 QEMU에서 수행합니다. 키보드와 ACPI 종료
지원 범위는 [실기기 안내](docs/ko/usb.md)를 참고하세요.

[Apache License 2.0](LICENSE)
