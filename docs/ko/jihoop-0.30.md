# Jihoop 0.30.0으로 Jihoox 개발하기

[English](../jihoop-0.30.md) · [빌드와 부팅](boot.md) · [작업 공간](workspace.md)

같은 버전의 Jihoop 컴파일러와 소스, 라이브러리를 사용하세요.
시스템 코드는 `.jhp`에 두고 증명과 효과를 검사하는 프로그램은
`.jihoop`에 작성합니다. 기존 JX64 이미지의 버전 1 헤더와 서비스 비트는
그대로 유지됩니다.

## 바뀐 기능 써 보기

[오프라인 빌드](../../README.ko.md#워크스페이스에서-부팅하기)를 마치고
Jihoox를 부팅한 뒤 `jihoox>`에 다음 명령을 입력합니다.

```jihoop
jihoox.run("/examples/jobs.jihoop")
jihoox.test("/examples/jxinfo")
jihoox.prove("/examples/jxinfo/tests/main.jihoop", "/grant")
jihoox.prove("/src/fs/words.jihoop", "/words")
jihoox.debug("/examples/welcome.jihoop", "/welcome")
jihoox.locate("/welcome", "main").line
```

- 미디어를 만들 때 [인사 프로그램](../../root/examples/welcome.jihoop)의
  증명을 검사합니다. 게스트에서 다시 빌드하려면 `jihoox.hello()`를 입력하세요.
  [작업 예제](../../root/examples/jobs.jihoop)는 실제로
  받은 권한과 자식 이미지의 요청을 읽고 출력, 종료 코드, 시간 경과를 확인합니다.
  부모에게 없는 스레드 서비스를 요구하는 두 번째 자식은 커널이 거부합니다.
- 호스트 패커와 UEFI 커널은 [부팅 아카이브](files.md#아카이브-형식)를 다룰 때
  검사된 리틀 엔디언 연산을 함께 사용합니다. 커널은 원본 바이트를 읽기
  전용으로 빌려서 복사 없이 읽습니다.
- `std.checked.jihoox`는 이미지가 요청한 권한과 실행 중인 프로세스가 받은
  권한을 `Option`으로 제공합니다. `canLaunch`는 부모에게 파일과 작업 권한이
  있는지, 자식의 요청이 부모 권한의 부분집합인지 확인합니다. 커널은 실행할
  때 권한을 다시 검사합니다.
- `jihoox.checked_ko()`나 `jihoox.checked()`로 증명 세션을 열고 `:quit`으로 기존 선언을
  보관한 작업 공간에 돌아오세요. `jihoox.edit`에서는 두 파일 형식 모두 **Tab**으로
  자동 완성하고 **Ctrl+K**로 검사하고 **Ctrl+R**로 실행할 수 있습니다.
- [`jihoox.prove`](workspace.md#증명-다시-검사하기)는 증명과 목표를 내보낸 뒤
  콘솔과 파일 권한만 가진 `/bin/jproof`를 실행합니다. 검증할 명제가 정해져
  있다면 목표를 따로 검토해 보관하세요. 커널의
  [프레임 할당기](memory.md#jihoox-안에서-증명-다시-검사하기)도 검사할 수 있습니다.
- [`jihoox.locate`](jx.md#소스-위치-찾기)는 함수 이름이나 예외가 발생한
  명령 주소로 원본 파일과 행, 열을 찾습니다. 위 예제의 마지막 식은 `5`를
  돌려줍니다. `jihoox.edit("/examples/welcome.jihoop:5:5")`로 그 위치를 여세요.
  한 번의 빌드에 사용한 소스와 결과 이미지를 함께 보관하세요.

## 빌드와 실행 시간 측정

AMD EPYC 9V74를 사용하고 CPU 할당량이 4개인 x86-64 Linux 호스트에서
측정한 중앙값입니다. Jihoop
[0.29.0](https://github.com/jihoop-lang/jihoop/commit/1c7da88b01e88317ff0238e063b45fcc54102411)과
[0.30.0](https://github.com/jihoop-lang/jihoop/commit/9b08cdcd74abe0e99cdd5ce4e2e584d19945d576)
각각의 컴파일러를 `-O3`으로 빌드하고 해당 버전의 라이브러리를
썼습니다. 빌드와 QEMU를 모두 `taskset -c 1`로 같은 논리 CPU에 고정했습니다.
CPU 시간은 `wait4`로 수집한 사용자 시간과 시스템 시간의 합입니다.
호스트의 부하와 에뮬레이션에 따라 경과 시간은 달라집니다.

### 같은 커널 소스로 비교하기

Jihoop 0.29.0은 새 커널에서 MMIO 값을 한 바이트씩 읽는 `movzx` 명령을
조립할 수 없고 `.jihoop` 모듈을 가져올 수 없습니다. 두 버전 모두 빌드할 수 있는
[Jihoox f8932c1](https://github.com/jihoop-lang/jihoox/commit/f8932c15376ed7033781a57efbd8710e889af43c)을
썼습니다. 두 컴파일러의 순서를 바꾸면서 각 명령을 다섯 번씩 실행합니다.

```sh
jihoop check --offline --target uefi -O3 src/main.jhp
jihoop build --offline --target uefi -O3 src/main.jhp -o out/benchmark.efi
```

| Jihoop | 작업 | 경과 시간 | CPU 시간 | 최대 RSS | EFI 크기 |
| --- | --- | ---: | ---: | ---: | ---: |
| 0.29.0 | 검사 | 1.100초 | 1.098초 | 62,088KiB | – |
| 0.29.0 | 빌드 | 0.987초 | 0.986초 | 62,088KiB | 238,080바이트 |
| 0.30.0 | 검사 | 0.629초 | 0.629초 | 57,120KiB | – |
| 0.30.0 | 빌드 | 0.680초 | 0.679초 | 57,120KiB | 239,616바이트 |

같은 소스에서 새 컴파일러가 사용한 CPU 시간과 메모리가 줄었습니다.
빌드한 EFI 이미지는 1,536바이트 커졌습니다.

### 부팅 이미지 전체 빌드

[Jihoox f1635b8](https://github.com/jihoop-lang/jihoox/commit/f1635b8ee4738193dfd90c9ce0e5a21cef3a57ea)과
Jihoop 0.30.0을 씁니다. `jihoop build --offline -O3`로
[로컬 캐시](boot.md#소스를-편집한-뒤-다시-빌드하기)를 한 번 채운 뒤 아래
두 명령의 순서를 바꿔 가며 세 번씩 실행합니다. 현재 커널만 다섯 번
빌드한 중앙값은 경과 시간 1.315초, CPU 시간 1.047초입니다.
`JIHOOX_NO_CACHE`는 Jihoox의 빌드 결과 재사용만 끕니다.
운영체제의 파일 캐시는 계속 사용할 수 있습니다.

| 명령 | 경과 시간 | CPU 시간 | 최대 RSS |
| --- | ---: | ---: | ---: |
| `JIHOOX_NO_CACHE=1 jihoop build --offline -O3` | 9.054초 | 7.356초 | 252,756KiB |
| `jihoop build --offline -O3` | 2.471초 | 1.946초 | 33,824KiB |

여섯 번의 빌드에서 두 파일의 SHA-256 해시가 각각 일치했습니다. EFI는
329,216바이트, `JIHOOX.FS`는 4,489,653바이트입니다. `root/` 아래의 파일을
편집할 때는 실행 파일 다섯 개를 재사용해 컴파일 시간을 줄입니다. 소스 복사와
인사 프로그램 컴파일, 아카이브 생성은 매번 수행합니다.

### 부팅과 첫 식 계산

QEMU 10.0.13에서 q35 TCG, 가상 CPU 두 개, 메모리 512MiB, OVMF, COM1과
`-display none -vga none`을 사용합니다. 이미지 순서를 바꾸며 세 번씩 부팅해
`ExitBootServices` 직후 첫 직렬 출력부터 `jihoox>`까지 걸린 시간을 잽니다.
이어 `6 * 7`을 입력하고 `42`와 다음 프롬프트가 나타날 때까지 시간을 잽니다.

| Jihoox | Jihoop | 커널 진입부터 프롬프트까지 | 첫 식 계산 |
| --- | --- | ---: | ---: |
| f8932c1 | 0.29.0 | 1.212초 | 0.722초 |
| f8932c1 | 0.30.0 | 1.178초 | 1.267초 |
| f1635b8 | 0.30.0 | 0.224초 | 0.538초 |

새 이미지는 미리 빌드한 인사 프로그램의 서비스 권한을 확인하고 바로
실행합니다. `:hello`와 `:files`로 게스트 안에서 각 예제를 다시 컴파일할 수
있습니다. 검증용 부팅과 하드웨어 부팅은 두 예제를 모두 컴파일하고 인사
프로그램이 호스트에서 만든 파일과 같은지도 확인합니다.

이전 셸은 식을 계산할 때 컴파일러를 두 번 실행합니다. 새 셸은 단일 식을
`jihoop eval`로 보내 한 번에 검사하고 실행합니다. 선언은 별도 검사에
통과할 때만 세션에 추가합니다.
