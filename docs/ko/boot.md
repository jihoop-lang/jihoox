# 펌웨어에서 Jihoox 콘솔까지

[English](../boot.md) · [진입점](../../src/main.jhp) · [메모리](memory.md) · [파일](files.md)

[빌드](../../build.jhp)를 실행하면 `out/esp/EFI/BOOT`에 파일 두 개가 생깁니다.
[실기기 빌드](usb.md)는 `out/hardware/EFI/BOOT`에 두 파일을 만듭니다.
`BOOTX64.EFI`에는 UEFI 로더와 커널이 들어 있습니다. `JIHOOX.FS`에는 게스트에서
실행할 셸, 편집기, 컴파일러, 증명 검사기, 라이브러리, [root](../../root/) 아래의 파일이 들어 있습니다.
Jihoox에서 커널을 다시 빌드해 바이트 단위로 비교할 수 있도록
[커널 소스](../../src/)와 EFI 이미지 사본도 담습니다. 두 파일을 같은 FAT
볼륨에 두세요. 펌웨어가 EFI 이미지를 불러오면 Jihoox가 셸과 편집기,
컴파일러와 증명 검사기를 [JX64](jx.md) 사용자 프로그램으로 실행합니다. 빌더는 부팅 파일을
배치하기 전에 각 프로그램의 형식을 확인합니다.

[빌드 준비 단계](../../tools/stage.jhp)에서는 `root/`, 커널 소스와 호스트 라이브러리를
별도 디렉터리에 복사한 뒤 EFI 이미지를 컴파일합니다. [패커](../../tools/pack.jhp)도
기본적으로 같은 복사본을 사용합니다. 컴파일 직후 원본을 편집해도
`jihoox.kernel_check()`에서 읽을 소스가 바뀌지 않습니다. 부팅 파일 두 개가 준비되면
`out/esp` 디렉터리를 교체합니다. 다시 빌드해도 유지할 게스트 파일은 `root/`에 두세요.
이미지 타깃은 [Jihoop으로 만든 FAT16 작성기](../../tools/fat.jhp)로 같은
디렉터리에 32MiB UEFI 디스크와 SHA-256 검증 파일도 만듭니다. 날짜와 할당
순서가 일정해서 부팅 파일 두 개가 같으면 디스크 전체가 바이트 단위로
일치합니다. 외부 포맷 도구는 필요하지 않습니다.
`(cd out && sha256sum -c jihoox.img.sha256)`으로 확인하세요.
[데스크톱 이미지](desktop.md)도 같은 구조와 커널을 사용합니다.

[빌드 도구](../../tools/media.jhp)는 기본적으로 `compiler/main.jhp`와 `proof/main.jhp`를
`x86_64-jihoox` 대상으로 `-O3` 옵션을 써서 교차 컴파일합니다. 호스트
컴파일러가 쓰는 라이브러리 옆에서 소스를 찾고 같은 라이브러리를 게스트에
넣습니다. `JIHOOP_LIB`로 라이브러리 경로를 지정할 수 있습니다.
소스가 없는 환경에서는 Jihoox용으로 빌드한 컴파일러 경로를
`JIHOOX_COMPILER`로 지정하세요. 이때 [`jihoox.prove`](workspace.md#증명-다시-검사하기)도
쓰려면 `--services console,files`를 지정해 같은 버전으로 빌드한 JX64
검사기 경로를 `JIHOOX_JPROOF`로 지정하세요. 생략하면 검사기를 넣지 않습니다.
지정한 파일의 권한이 다르면 빌드를 중단합니다. 게스트 라이브러리는 `JIHOOX_LIB`로
바꿀 수 있습니다. 커널 재빌드 결과가 바이트 단위로 같으려면 호스트와
게스트의 도구를 같은 리비전으로 맞추세요.

빌드할 때마다 복사한 [인사 프로그램](../../root/examples/welcome.jihoop)의
증명을 확인하고 `-O3`으로 컴파일합니다. 빌더는 `/hello`를 예약하고 콘솔과
파일 권한만 요청했는지 검사합니다. 일반 부팅은 이 프로그램을 바로
실행합니다. 게스트 안에서 다시 컴파일하려면 `jihoox.hello()`를, 파일 예제를
실행하려면 `jihoox.files()`를 입력하세요. 검증용 부팅과 하드웨어 부팅은 두
검사를 모두 수행하고 새로 빌드한 인사 프로그램이 아카이브에 있는
파일과 바이트 단위로 일치하는지 확인합니다.

[SDK](sdk.md)는 게스트의 `/lib/jihoox`와 호스트의 `out/sdk/lib/jihoox`에
같은 [소스](../../src/sdk/)를 설치합니다. 선택 앱은 `jihoop -C desktop fetch --locked`로
한 번 내려받습니다. `jihoop build desktop_image --offline -O3`로 데스크톱
디스크를 만들거나 `jihoop build gui --offline -O3`로 바로 부팅하세요.
기본 이미지의 EFI 커널을 그대로 사용하며 앱과 글꼴은 JIHOOX.FS에 들어갑니다.

## 호스트에서 Jihoox 앱 빌드하기

Jihoox 저장소에서 Jihoop 0.30.0 컴파일러와 같은 버전의 라이브러리를
사용하세요. SDK를 만들 때 커널 이미지나 컴파일러 소스, 에뮬레이터는
필요하지 않습니다. 빌드가 성공할 때마다 `out/sdk` 디렉터리를 교체하므로
프로그램은 그 밖에 저장하세요.

```sh
jihoop build sdk --offline
cat > out/sdk-demo.jhp <<'JHP'
import jihoox.version { ABI }

fn main() { println("Jihoox SDK ABI", ABI) }
JHP
JIHOOP_LIB="$PWD/out/sdk/lib" jihoop build --offline --target jihoox \
    --services console out/sdk-demo.jhp -o out/sdk-demo
```

`out/sdk-demo`는 콘솔 권한만 요청하는 [JX64](jx.md) 앱입니다.
`JIHOOP_LIB`는 이 빌드 한 번에만 적용되며 호스트에 설치한 라이브러리는
그대로 유지됩니다. Jihoox 프롬프트에서는 `import jihoox.version as sdk`를
입력한 뒤 `sdk.ABI`를 실행해 보세요. 두 환경에서
[같은 모듈](../../src/sdk/version.jhp)을 사용합니다.

SDK 빌드는 `std`, `libjihoop`과 `src/sdk/`의 모듈을 `out/sdk/lib` 아래에
배치합니다. 부팅 파일을 만들 때는 `/src/sdk/`와 같은 시점에 복사한 소스를
`/lib/jihoox/`에 넣습니다. 두 빌드 모두 `JIHOOX_LIB`로 게스트 라이브러리를
지정할 수 있습니다. 지정한 라이브러리에 이미 `jihoox/`가 있으면 파일 이름과
내용이 SDK와 모두 일치해야 합니다. 충돌하면 기존 빌드 결과를 유지합니다.

## 소스를 편집한 뒤 다시 빌드하기

[빌더](../../tools/compiler.jhp)는 실행 파일 다섯 개를 따로 보관합니다.
`root/`의 예제만 편집하거나 부팅 모드나 받은 프로젝트만 바꾸면 모두
재사용할 수 있습니다. 아카이브에는 매번 최신 게스트 파일을 넣습니다.

| 저장 경로 | 다시 빌드하는 경우 |
| --- | --- |
| `out/.guest-compiler` | 호스트 컴파일러나 `compiler/`, `proof/`, `lib/`가 바뀔 때 |
| `out/.guest-jproof` | 호스트 컴파일러나 `proof/`, `lib/`가 바뀔 때 |
| `out/.guest-kernel`, `out/.guest-editor`, `out/.guest-shell` | 호스트 컴파일러나 `src/`, `lib/`, 최적화 단계가 바뀔 때 |

빌드에 사용한 복사본으로 SHA-256 키를 계산합니다. 호스트 실행 파일과
타깃, 진입 파일, 컴파일 옵션, 정렬한 상대 경로와 파일 내용을 반영합니다.
각 결과물은 해당 키와 이미지 해시, 파일 형식이 모두 맞아야 재사용합니다.
JX64에서는 서비스 요청도 확인합니다. 셸과 검사기에는 콘솔과 파일만 허용합니다.

캐시는 신뢰하는 작업 공간에 두는 개인용 빌드 결과물입니다.
캐시가 없거나 손상됐거나 저장할 수 없어도 새로 빌드할 수 있습니다.
빌더는 캐시 이름이 심볼릭 링크이면 무시하고 새 결과는 한 번의 원자적인
이름 변경으로 교체합니다. `JIHOOX_COMPILER`를 지정하면 캐시를 거치지
않습니다.

캐시를 읽거나 갱신하지 않고 소스에서 컴파일하려면 다음을 실행하세요.

```sh
JIHOOX_NO_CACHE=1 jihoop build --offline -O3
```

캐시를 새로 만들려면 위 표에서 해당 파일만 지우세요.
`out/`의 다른 파일에는 저장한 작업이 있을 수 있습니다.
`jihoop test --offline -O3 media/cache media/cache_recovery media/checker_cache media/checker_image media/system_cache media/greeting`로
소스와 옵션 변경, 권한 확인, 손상된 파일 복구와 우회 경로를 시험합니다.

## 부팅해 보기

호스트에 이 소스와 맞는 Jihoop 컴파일러와 라이브러리를 준비하고
Jihoox 저장소에서 실행하세요. 에뮬레이터에는 `qemu-system-x86_64`와
서로 호환되는 OVMF 코드와 변수 파일이 필요합니다. 경로가
[기본값](../../tools/media.jhp)과 다르면 `QEMU_SYSTEM_X86_64`, `OVMF_CODE`,
`OVMF_VARS`를 지정하세요.

```sh
jihoop build --offline -O3
jihoop build boot --offline -O3 -- -display none
```

두 번째 명령은 부팅 파일을 준비하고 QEMU에서 x86-64 CPU 두 개로 부팅합니다.
`--` 뒤에 `-smp 1`이나 `-smp 4`를 추가해 [CPU 수](smp.md)를 바꿀 수 있습니다.
부팅 볼륨은 읽기 전용입니다. 에뮬레이터는 변수 저장소의 임시 사본을 씁니다.
프레임버퍼를 창으로 보려면 `-- -display none`을 빼세요.
`--` 뒤에 `-vga none`도 추가하면 그래픽 장치 없이 시리얼만으로 부팅할 수 있습니다.
화면과 콘솔에 사용할 수 있는 옵션은 [QEMU 문서](https://www.qemu.org/docs/master/system/invocation.html)를 참고하세요.

시리얼 콘솔에서 다음 두 줄을 확인하세요.

```text
Jihoox entered after ExitBootServices
[ok] Boot services terminated
```

첫 줄은 커널의 COM1 드라이버가 출력합니다. 두 번째 줄은 새 커널 스택에서
출력하며 지원하는 화면에도 나타납니다. 그다음 커널이 자체 페이지 테이블과
인터럽트 처리기를 설치하고 사용자 프로그램을 시작합니다.
QEMU와 OVMF에서 서명 없는 EFI 이미지를 테스트합니다.
커널은 x86-64 롱 모드, 4단계 페이징, SSE2와 실행 금지 비트를 전제로 합니다.

## 펌웨어가 넘기는 정보

1. [로더](../../src/boot/uefi.jhp)는
   [실행 중인 EFI 이미지](https://uefi.org/specs/UEFI/2.10/09_Protocols_EFI_Loaded_Image.html)에서
   부팅 장치 핸들을 얻습니다. 이 장치의 파일 시스템을 열어
   `\EFI\BOOT\JIHOOX.FS`를 연속된 로더 데이터 영역에 읽고 파일과 루트 핸들을
   모두 닫습니다. 파일이 비었거나 중간에 끝나거나 16 MiB를 넘으면 부팅에
   실패합니다. 커널이 제어권을 넘겨받은 뒤 [마운트](files.md)할 때 아카이브
   내용을 검사합니다.
2. 콘솔의 그래픽 프로토콜을 우선 확인한 뒤 필요하면 시스템에서 찾습니다.
   펌웨어에 10ms 지연을 요청하고 전후로 타임스탬프 카운터를 읽어
   [타이머 보정](kernel.md)에 씁니다. ACPI 루트 포인터가 있으면 기록합니다.
   ACPI 2.0 이상 테이블을 먼저 찾고 없으면 ACPI 1.0을 찾습니다.
   ACPI가 있으면 [다른 CPU를 가동](smp.md)하기 위해 640 KiB 아래에 한 페이지를
   요청합니다. 커널은 페이지 테이블을 교체하기 전에 CPU ID와
   [ACPI 종료 정보](usb.md#전원-끄기)를 검사합니다.
3. [메모리 맵과 현재 키](https://uefi.org/specs/UEFI/2.10/07_Services_Boot_Services.html)를
   얻습니다. 맵과 아카이브는 `AllocateMaxAddress`로 할당하며 마지막 바이트의
   최대 주소를 `0xffffffff`로 지정합니다. 두 영역은 16 MiB 이상 4 GiB 미만에,
   페이지 경계에 정렬된 EFI 이미지는 16 MiB 이상 64 GiB 미만에 들어가야 합니다.
   4 GiB 이상에서는 PE 섹션만 각 섹션의 권한에 따라 매핑합니다.
4. 최종 맵을 받은 직후 다른 펌웨어 호출 없이 `ExitBootServices`를 호출합니다.
   키가 바뀌면 맵을 다시 읽습니다. 버퍼를 늘리는 중에도 맵이 바뀔 수 있습니다.
   로더는 맵을 최대 16번 요청하며 첫 종료 시도 전에 한 페이지를 여분으로
   확보합니다. 펌웨어가 알리는 버전이 [UEFI 2.9](https://uefi.org/specs/UEFI/2.9_A/07_Services_Boot_Services.html)
   미만이면 [이전 버전과의 호환성](https://uefi.org/sites/default/files/resources/UEFI_Spec_2_8_final.pdf#page=291)을
   위해 재시도할 때 추가 할당 없이 이 공간을 다시 씁니다.
5. [BootInfo](../../src/boot/info.jhp)는 이미지 위치와 크기, 아카이브,
   선택적인 그래픽과 ACPI 정보, 최종 버전 1 메모리 맵을 전달합니다.
   항목 간격에는 펌웨어가 넣은 여백도 포함됩니다. 커널은 이 메모리를 예약해
   두며 펌웨어 서비스 포인터는 보관하지 않습니다.

제어권을 넘겨받기 전에 Jihoox는 [SMBIOS 진입점](https://www.dmtf.org/sites/default/files/standards/documents/DSP0134_3.9.0.pdf#page=22)도
32비트와 64비트 형식으로 찾습니다. 최종 메모리 맵을 검증한 뒤 페이지 테이블을
바꾸기 전에 [판독 코드](../../src/boot/smbios.jhp)가 체크섬을 검사하고
예약된 데이터 영역 안에서만 표를 읽습니다. 유형 1, 2, 4, 16, 17에서
제품명, CPU 모델명과 시스템 메모리 합계만 보관합니다.
[`jihoox.fetch()`](workspace.md#시스템-정보-보기)는 펌웨어를 다시 호출하지 않고 저장한
값을 표시합니다. 표가 없거나 잘못된 경우 해당 항목을 생략합니다.

## 화면 읽기

[프레임버퍼 콘솔](../../src/drivers/framebuffer.jhp)은 32비트 RGB 또는 BGR
픽셀에 직접 씁니다. [그래픽 프로토콜이 알려 준 줄 간격](https://uefi.org/specs/UEFI/2.10/12_Protocols_Console_Support.html)을
쓰므로 각 줄 끝의 여백은 건드리지 않습니다. [화면 전용 매핑](../../src/memory/video.jhp)으로
4 GiB 위에 있는 프레임버퍼도 표시합니다. 부팅 시에는 CPU가 RAM에 저장한
글자를 비교해 스크롤합니다. 부팅 후 `jihoox.gpu_scroll(true)`으로
[스크롤과 화면 채우기 가속](gpu.md#콘솔-가속-사용하기)을 켤 수 있습니다.
그래픽 장치가 없거나 지원하지
않는 형식이면 COM1을 사용할 수 있습니다. 내장 글꼴은 출력 가능한 ASCII,
현대 한글 11,172자와 호환 자모 51자를 지원합니다. 한글 한 글자는 두 칸을
씁니다. **Ctrl+O**로 두벌식을 켜거나 COM1으로 UTF-8을 입력할 수 있습니다.
`:help ko`로 사용법을 확인하세요. [화면](framebuffer.md)에서 `?`로 표시되는
다른 문자는 COM1에서 원래 바이트로 확인하세요.

상단 막대에는 [작업 공간](workspace.md)이나 파일 이름과 입력 장치가 표시됩니다.
`jihoox.log()`로 부팅 기록을 확인할 수 있습니다. Page Up과 Page Down은 입력 줄을 그대로
두고 지난 출력 256줄까지 보여 줍니다. `jihoox.system()`을 입력하면 상단에 4 GiB 아래의
마지막 일반 메모리 페이지나 로더 페이지까지 펌웨어의 메모리 배치가 나타납니다.
민트색은 일반 RAM, 보라색은 로더 페이지, 회색은 비어 있는 주소 구간과 나머지
예약 영역입니다. [할당기](memory.md)는 하위 16 MiB와 자체 관리 표도 제외합니다.
현재 할당량은 명령 출력에 표시됩니다.

## 부팅 실패 진단하기

* 펌웨어에서 `Jihoox could not load`가 보이면 부팅 파일 두 개가 같은 볼륨에
  있는지 확인하고 아카이브를 다시 빌드하세요.
* 처음으로 종료를 시도하기 전에 잘못된 맵을 받으면 펌웨어에 오류를 반환합니다.
  종료를 시도한 뒤에는 펌웨어가 이미 일부 기능을 중단했을 수 있습니다.
  복구할 수 없는 오류가 생기면 COM1과 사용 가능한 프레임버퍼에 상태 코드를
  출력하고 멈춥니다.
  펌웨어 콘솔을 다시 호출하거나 펌웨어로 돌아가지 않습니다.
* 커널 진입 메시지 이후에는 시리얼의 마지막 출력으로 어느 단계에서 실패했는지
  확인하세요. 그래픽 창이 비어 있어도 부팅이 계속될 수 있습니다.

[로더 테스트](../../tests/cases/boot.jhp)는 짧은 읽기, 메모리 맵 증가,
키 변경을 재현합니다. [화면 테스트](../../tests/cases/framebuffer.jhp)는 호스트에서
픽셀 순서, 줄 끝 여백, 스크롤 기록, 커서 이동과 편집 화면 복원를 검사합니다.

```sh
jihoop test boot/handoff boot/map_error
jihoop test --offline -O3 boot framebuffer media/snapshot
```
