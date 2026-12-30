# Jihoox

[English](README.md) · [작업 공간](docs/ko/workspace.md) · [부팅](docs/ko/boot.md) · [USB](docs/ko/usb.md) · [커널](docs/ko/kernel.md) · [메모리](docs/ko/memory.md) · [파일](docs/ko/files.md)

Jihoox는 Jihoop으로 만든 실험용 x86-64 커널입니다. 부팅하면 바로
Jihoop 식을 입력하고 함수를 정의하거나 RAM 디스크에서 프로그램을 편집할 수
있습니다. `:kernel`로 실행 중인 커널을 다시 빌드하면 부팅에 사용한 EFI
이미지와 한 바이트씩 비교합니다.

![선언을 저장하고 파일을 살펴본 뒤 프로그램을 실행한 Jihoox 화면](docs/boot.png)

펌웨어는 EFI 애플리케이션 하나를 실행합니다. `ExitBootServices` 이후에는
Jihoox가 CPU, 페이지 테이블, 콘솔과 RAM 파일 시스템을 관리합니다.
기존 x86-64 Linux용 정적 Jihoop 실행 파일을 링 3 프로세스로 띄우고
컴파일러에 필요한 시스템 호출을 처리합니다. x86-64용 인라인 어셈블리를
포함한 커널 전체를 Jihoop 도구로 빌드합니다.

## 워크스페이스에서 부팅하기

x86-64 Linux 호스트에서 `jihoop`과 `jihoox` 저장소를 같은 디렉터리에
둡니다. 커널에서 Jihoop의 x86-64 입출력 명령, `std.repl`과
UEFI `Stall` 바인딩을 사용합니다. 워크스페이스 최상위에서
해당 컴파일러를 한 번 빌드합니다.

```sh
./jihoop/bootstrap/stage1
export PATH="$PWD/jihoop/out:$PATH"
cd jihoox
jihoop build --offline -O3
```

`out/esp/EFI/BOOT/` 아래에 `BOOTX64.EFI`와 `JIHOOX.FS`가 생깁니다.
두 파일을 함께 두세요. 실행하려면 x86-64용 QEMU와 OVMF가 필요합니다.
기본 펌웨어 경로는 `/usr/share/OVMF/OVMF_CODE_4M.fd`와
`/usr/share/OVMF/OVMF_VARS_4M.fd`입니다. 설치 위치가 다르면
`OVMF_CODE`, `OVMF_VARS`, `QEMU_SYSTEM_X86_64`로 경로를 지정합니다.
QEMU는 임시 변수 저장소와 읽기 전용 부팅 볼륨을 사용합니다.

```sh
jihoop build boot --offline -O3
```

터미널에서만 실행하려면 뒤에 `-- -display none`을 붙이세요.
`-vga none`까지 추가하면 프레임버퍼 없이 부팅합니다. 기본 구성은 가상 CPU
한 개, 메모리 512MiB, TCG입니다. mtools가 있다면
`jihoop build image --offline -O3`로 32MiB FAT 디스크 이미지
`out/jihoox.img`를 만들 수 있습니다.

## USB로 PC 부팅하기

`jihoop build hardware --offline -O3`로 x86-64 UEFI 실기기 부팅을 준비합니다.
`out/hardware/EFI/BOOT/`에 생긴 두 파일을 USB의 FAT32 EFI 시스템 파티션에
있는 `EFI/BOOT/`로 복사하세요. [USB 안내](docs/ko/usb.md)에 필요한 조건과
입력 확인 방법을 정리했습니다. 이 모드는 키보드가 없어도 커널을 자동으로
다시 빌드하고 콘솔을 열어 둡니다. 빌드는 `out/`에만 파일을 만듭니다.

## 프롬프트에서 작업하기

xHCI에 직접 연결한 USB HID 부트 키보드, PS/2 또는 COM1을 사용할 수 있습니다.
`jihoox>`에서 다음 코드를 한 줄씩 입력하고 Enter를 누르세요.

```text
let x = 6
x * 7
fn twice(n) = n + n
twice(x)
```

두 식의 결과는 `42`와 `12`입니다. 위아래 방향키로 이전 입력을 불러오고
Tab으로 명령과 경로를 완성할 수 있습니다. `:help`는 [명령 안내](docs/ko/workspace.md)를,
`:log`는 부팅 중 검사한 내용을 보여 줍니다.

`:edit /examples/greet.jhp`로 파일을 열고 **Ctrl+R**을 누르세요.
`Name>`에 이름을 입력한 뒤 계속 편집할 수 있습니다. **Ctrl+S**는 RAM에
저장하고 **Esc**는 프롬프트로 돌아갑니다. `:run`으로 같은 예제를 바로 실행할 수도 있습니다.

**전원을 끄려면** `:shutdown`을 입력한 뒤 확인 질문에 `y`를 쓰고 Enter를
누르세요. Enter만 누르면 취소합니다. `:system`으로 ACPI 종료 지원 여부를
확인할 수 있습니다. 전원을 끄면 수정한 내용은 모두 사라집니다.

## 변경 사항 확인하기

```sh
jihoop test --groups
jihoop test --offline -O3 elf/image regions/holes input/scancodes
jihoop test --offline -O3 workspace editor framebuffer acpi
jihoop test --offline -O3 guest/compiler
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/disk interactive/usb interactive/usb_serial
```

두 게스트 테스트는 QEMU와 OVMF에서 페이지 재사용, 타이머 선점, 링 3 예외
복구와 커널 재빌드를 검사합니다. 그래픽 장치가 없는 구성은 256MiB를
사용합니다. 대화형 테스트는 mtools로 부팅 이미지를 만든 뒤 PS/2, USB 키보드,
시리얼 입력을 확인합니다. 증명을 독립적으로 확인하려면
`jihoop -C ../jihoop build jproof --offline`으로 `jproof`를 빌드하고
`jihoop ci proofs --offline`을 실행합니다. [증명 범위](docs/ko/memory.md)와
[CI 작업 목록](ci.jhp)도 참고하세요.

## 현재 범위

QEMU의 OVMF 환경에서 테스트합니다. EFI 이미지는 서명하지 않았습니다.
사용자 프로세스 한 개를 포그라운드에서 실행합니다. ELF 로더와 시스템 호출은
정적 Jihoop 도구와 호환 프로그램을 지원합니다. 동적 링크, 사용자 프로그램의
자식 프로세스 생성, 네트워크, 디스크 영구 저장은 지원하지 않습니다.
재부팅하면 원본 파일로 돌아갑니다. 신뢰할 수 있는 게스트 프로그램을
사용하세요. 이전 USB 빌드의 실기기 부팅을 확인했고 자동 검사는 QEMU에서
수행합니다. 키보드와 ACPI 종료 지원 범위는 [실기기 안내](docs/ko/usb.md)를 참고하세요.

[Apache License 2.0](LICENSE)
