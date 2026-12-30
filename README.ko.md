# Jihoox

[English](README.md) · [부팅](docs/ko/boot.md) · [커널](docs/ko/kernel.md) · [메모리](docs/ko/memory.md) · [파일](docs/ko/files.md)

Jihoox는 Jihoop으로 만든 실험용 x86-64 커널입니다. QEMU로 부팅하고
**K**를 누르면 게스트 안에서 실행 중인 Jihoop 컴파일러가 커널을 다시
빌드합니다. Jihoox는 결과물을 부팅할 때 사용한 EFI 이미지 사본과
한 바이트씩 비교합니다.

![QEMU에서 Jihoop 컴파일러로 커널을 다시 빌드한 Jihoox 화면](docs/boot.png)

펌웨어는 EFI 애플리케이션 하나를 실행합니다. `ExitBootServices` 이후에는
Jihoox가 CPU, 페이지 테이블, 콘솔과 RAM 파일 시스템을 관리합니다.
기존 x86-64 Linux용 정적 Jihoop 실행 파일을 링 3 프로세스로 띄우고
컴파일러에 필요한 시스템 호출을 처리합니다. x86-64용 인라인 어셈블리를
포함한 커널 전체를 Jihoop 도구로 빌드합니다.

## 워크스페이스에서 부팅하기

x86-64 Linux 호스트에서 `jihoop`과 `jihoox` 저장소를 같은 디렉터리에
둡니다. 이 워크스페이스에 있는 `asm entry`, 반환하지 않는 네이티브 콜백,
확장된 `libjihoop.uefi` 바인딩이 필요합니다. 워크스페이스 최상위에서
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

## 컴파일러 사용하기

부팅하면 컴파일러가 버전을 출력하고 [hello.jhp](root/examples/hello.jhp)를
빌드합니다. 새 ELF를 실행하면 `6 * 6 + 6 = 42`와 종료 코드 42가
표시됩니다. 이어서 [파일 예제](root/examples/files.jhp)가 `jihoop run`으로
실행되어 NUL 문자가 포함된 파일을 쓰고 읽은 뒤 삭제합니다.

QEMU 키보드와 COM1에서 다음 단축키를 사용할 수 있습니다.

| 키 | 동작 |
| --- | --- |
| **E** | Jihoop 식을 입력합니다. `let n = 9; n * n + 2`를 쓰고 Enter를 누르면 `83`이 나옵니다. |
| **R** | 소스의 절대 경로를 입력합니다. 빈 줄에서 Enter를 누르면 [greet.jhp](root/examples/greet.jhp)가 이름을 묻습니다. |
| **K** | `/src/main.jhp`를 `x86_64-uefi`용 `/rebuilt.efi`로 빌드하고 `/boot/original.efi`와 비교합니다. |
| **Enter** | 인사 예제를 다시 빌드하고 실행합니다. |
| **V** | 게스트 컴파일러의 버전을 출력합니다. |
| **F** | 바이너리 파일 예제를 다시 실행합니다. |

직접 작성한 프로그램을 실행하려면 `root/demo.jhp`에 소스를 넣고 부팅
볼륨을 다시 빌드하세요. 부팅 후 **R**을 누르고 `/demo.jhp`를 입력합니다.
한 줄에 출력 가능한 ASCII 문자 72자까지 입력할 수 있습니다.
Backspace로 한 글자를 지우고 Enter로 제출합니다. 빈 줄에서 Ctrl+D를
누르면 입력이 끝납니다. Esc로 입력을 취소하거나 실행 중인 프로그램을
중단할 수 있습니다.

## 변경 사항 확인하기

```sh
jihoop test --groups
jihoop test --offline -O3 elf/image regions/holes input/scancodes
jihoop test --offline -O3 guest/compiler
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/disk
```

두 게스트 테스트는 QEMU와 OVMF에서 페이지 재사용, 타이머 선점, 링 3 예외
복구와 커널 재빌드를 검사합니다. 그래픽 장치가 없는 구성은 256MiB를
사용합니다. 디스크 테스트는 mtools로 일반 부팅 이미지를 만든 뒤 PS/2 키
입력을 보냅니다. 증명을 독립적으로 확인하려면
`jihoop -C ../jihoop build jproof --offline`으로 `jproof`를 빌드하고
`jihoop ci proofs --offline`을 실행합니다. [증명 범위](docs/ko/memory.md)와
[CI 작업 목록](ci.jhp)도 참고하세요.

## 현재 범위

현재 대상은 서명하지 않은 EFI 이미지와 QEMU의 OVMF 환경입니다.
사용자 프로세스 한 개를 포그라운드에서 실행합니다. ELF 로더와 시스템 호출은
정적 Jihoop 도구와 호환 프로그램을 지원합니다. 동적 링크, 사용자 프로그램의
자식 프로세스 생성, 네트워크, 디스크 영구 저장은 지원하지 않습니다.
재부팅하면 원본 파일로 돌아갑니다. 신뢰할 수 있는 게스트 프로그램을
사용하세요. 실기기 동작과 다중 사용자 격리는 검증하지 않았습니다.

[Apache License 2.0](LICENSE)
