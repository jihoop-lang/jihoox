# USB로 부팅하고 키보드 확인하기

[English](../usb.md) · [빌드](../../README.ko.md) · [펌웨어 인계](boot.md) · [커널](kernel.md)

서명 없는 EFI 프로그램을 실행할 수 있는 x86-64 UEFI 실험용 PC를 사용하세요.
전원을 켜기 전에 유선 USB 키보드를 메인보드 포트에 직접 연결합니다.
키보드가 없어도 Jihoox는 부팅 검사를 끝까지 진행합니다.

## USB 준비하기

먼저 [같은 워크스페이스의 Jihoop 컴파일러](../../README.ko.md#워크스페이스에서-부팅하기)를
빌드합니다. Jihoox 저장소에서 다음 명령을 실행하세요.

```sh
jihoop build hardware --offline -O3
```

1. USB의 모델명과 용량을 확인하고 해당 USB의 FAT32 EFI 시스템 파티션을
   마운트합니다. PC 내부 디스크의 EFI 파티션은 그대로 둡니다.
2. 기존 `EFI/BOOT/BOOTX64.EFI`와 `EFI/BOOT/JIHOOX.FS`가 있으면 백업합니다.
   `out/hardware/EFI/BOOT/`에 생긴 두 파일을 USB의 `EFI/BOOT/`에 복사합니다.
   빌드 명령은 복사할 파일만 준비합니다.
3. 쓰기를 완료하고 마운트를 해제합니다. 읽기 전용으로 다시 마운트해
   두 파일을 원본과 비교한 뒤 한 번 더 마운트를 해제합니다.
4. 펌웨어의 일회성 부팅 메뉴에서 UEFI 방식으로 USB를 선택합니다.
   기본 부팅 순서는 유지합니다.

펌웨어가 EFI 프로그램을 읽고 프로그램이 부트 서비스를 종료하기 전에
같은 볼륨에서 아카이브를 읽습니다. 이후 파일은 RAM에만 존재합니다.
Jihoox에서 수정한 내용은 재부팅할 때 사라집니다.

## 결과 확인하기

`jihoox>`에서 `jihoox.log()`를 실행하면 부팅 기록이 나타납니다. COM1에는 부팅할 때부터
기록이 전달됩니다. 화면에 다 들어오지 않으면 Page Up으로 이전 출력을 살펴보세요.

| 부팅 기록 | 확인한 내용 |
| --- | --- |
| `[ok] Boot services terminated` | Jihoox가 자체 스택에서 실행 중입니다. |
| `[ok] Online CPUs` | 부팅 CPU를 포함해 스케줄러에 참여한 논리 CPU 수입니다. |
| `[ok] Identical kernel image` | 게스트 컴파일러가 다시 만든 EFI 파일이 원본과 바이트 단위로 일치합니다. |
| `[ok] Hardware boot complete` | 시작 프로그램 실행과 자동 커널 재빌드에 성공했습니다. |
| `[ok] USB keyboard online` | 부트 키보드 인터페이스를 설정했습니다. 제조사와 제품 ID, PCI 주소와 컨트롤러 포트가 함께 표시됩니다. |

**키 입력은 따로 확인하세요.** [프롬프트](workspace.md)에서 `let x = 6`을 입력하고
Enter를 누른 뒤 `x * 7`을 입력하고 다시 Enter를 누르면 `42`가 나옵니다.
`jihoox.kernel_check()`로 커널을 다시 빌드해 비교할 수 있습니다. 마우스나 수신기도 키보드
인터페이스를 제공할 수 있습니다. 키보드를 인식했다고 나오는데 입력이 안 되면
장치 ID를 확인하세요.

**코드 자동완성도 확인하세요.** 새 프롬프트에서 `p`를 입력하고 Tab을 누르면
`print`까지 완성됩니다. `(42)`를 덧붙이고 Enter를 눌러 보세요. `path` 같은 이름도
정의했다면 `pr` 다음에 Tab을 누르세요. `p` 뒤에 공백만
생긴다면 `jihoox.version()`으로 컴파일러 버전을 확인하세요. 시작 화면에 `Jihoox / JX64`가
있는지 보고 부팅 파일 **두 개 모두** 같은 빌드의 원본과 비교하세요. 예전 커널에서는
`:ru`가 완성돼도 코드에 Tab을 누르면 항상 들여쓰기가 될 수 있습니다.

**병렬 실행도 확인하세요.** `jihoox.run("/examples/parallel.jhp")`를 실행한 뒤
`jihoox.system()`을 입력하세요. `count 512`와 각 CPU의 작업 전환 횟수를 확인합니다.
[CPU 마스크](smp.md)에는 작업 스레드가 실행 중에 확인한 CPU가 표시됩니다.
CPU가 하나면 같은 예제로 타이머 선점을 확인할 수 있습니다.

`No local keyboard detected`가 나오면 허브나 도크를 빼고 다른 컨트롤러의 포트에
직접 연결해 다시 부팅하세요. COM1 콘솔이 있으면 115200 8N1로 입력할 수
있습니다. 부팅 중 멈추면 마지막 줄과 PCI 주소, `[skip]`, `[panic]` 메시지가
보이도록 사진을 남겨 주세요.

## 전원 끄기

`jihoox.shutdown()`을 입력하고 Enter를 누르세요. 확인 질문에 `y`를 쓰고 한 번 더
Enter를 누르면 전원이 꺼집니다. Enter만 누르거나 Esc를 누르면 취소합니다.
파일과 선언은 RAM에만 있습니다. `jihoox.system()`으로 전원 종료 지원 여부를 확인하세요.

커널은 페이지 테이블을 교체하기 전에 [ACPI 테이블](../../src/drivers/acpi.jhp)의
체크섬과 주소 범위를 검사합니다. DSDT나 SSDT의 루트에서 정적인 `_S5`
패키지를 찾고 [x86 드라이버](../../src/arch/x86_64/power.jhp)로 고정 PM1
시스템 입출력 레지스터를 사용합니다. `_PTS` 같은 AML 메서드를 실행하거나
하드웨어 축소형 ACPI 시스템을 끄는 기능은 없습니다. 종료 정보를 찾지 못하면
지원하지 않는다는 안내를 표시합니다. [종료 과정](kernel.md#안전한-종료)에서
백그라운드 작업을 중단하고 USB 컨트롤러가 정지할 때까지 기다립니다.
S5 요청 뒤에도 전원이 켜져 있으면 키보드 재연결을 시도하고 세션으로
돌아옵니다. 중단한 작업은 복구되지 않습니다. 키보드가 응답하지 않으면
COM1을 사용하세요. [ACPI 전원 전환 규격](https://uefi.org/specs/ACPI/6.5/16_Waking_and_Sleeping.html)도 참고하세요.

## 입력이 들어오는 경로

`ExitBootServices` 후 [PCI 검색 코드](../../src/arch/x86_64/pci_config.jhp)가
세그먼트 0에서 xHCI 컨트롤러를 최대 8개까지 찾습니다.
[드라이버](../../src/drivers/xhci.jhp)는 펌웨어에 제어권을 요청하고 컨트롤러를
초기화합니다. 4 GiB 아래에 고정한 메모리에 명령 링과 이벤트 링을 배치합니다.
컨트롤러가 물리 주소를 그대로 사용하고 CPU와 DMA 사이에 캐시 일관성이
유지되는 환경을 전제로 합니다. Jihoox는 IOMMU를 설정하지 않습니다.

부팅 시 USB 2 루트 포트에 직접 연결된 1.5, 12, 480 Mb/s 장치를 확인하고
컨트롤러당 키보드를 최대 4대까지 사용합니다.
[장치 설정 코드](../../src/drivers/xhci/device.jhp)는 첫 번째 구성 기술자를
최대 4096바이트까지 읽습니다. 대체 설정 0에서 HID 부트 키보드를 찾아
부트 프로토콜을 요청합니다. 키보드마다 인터럽트 IN 엔드포인트에 입력 요청을
4개씩 걸어 둡니다. 타이머가 입력 스레드를 깨우면 완료된 전송을 확인합니다.
[HID 디코더](../../src/drivers/hid.jhp)는 새로 누른 키를 미국식 자판에 맞게
변환해 PS/2 및 시리얼 입력과 같은 문자 큐에 넣습니다.

현재 커널은 USB 허브, 부팅 후 연결, USB 저장 장치와 마우스를 지원하지 않습니다.
처음에 USB에서 파일을 읽는 작업은 펌웨어가 처리합니다.
[xHCI 명세](https://cdrdv2-public.intel.com/625472/625472_xHCI_Rev1_2b.pdf)와
[HID 1.11 부록 B](https://www.usb.org/sites/default/files/documents/hid1_11.pdf)도 참고하세요.

방향키, Backspace, Delete는 길게 누르면 잠시 뒤 반복됩니다.
Enter와 Ctrl 조합은 새로 누를 때만 처리합니다.

## QEMU에서 재현하기

```sh
jihoop test --offline -O3 pci hid xhci
jihoop test --offline -O3 interactive/usb interactive/usb_serial
```

두 번째 명령에는 QEMU와 OVMF가 필요합니다. 두 테스트 모두 i8042와
PIT를 끄고 읽기 전용 USB 디스크에서 부팅합니다. 첫 테스트는 링의 끝에서
처음으로 돌아온 뒤에도 키 입력을 확인합니다. 두 번째는 USB 마우스와 저장
장치만 연결한 상태에서 COM1으로 입력합니다.
