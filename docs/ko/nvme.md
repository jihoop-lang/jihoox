# NVMe에 작업 파일 저장하기

[English](../nvme.md) · [작업 공간](workspace.md) · [파일](files.md) · [Studio](studio.md)

[부팅 환경](../../README.ko.md#워크스페이스에서-부팅하기)에 맞춰 OVMF와
`nvme`, `nvme-ns` 장치를 지원하는 QEMU를 준비합니다. Jihoox 저장소에서
다음 명령을 실행하세요.

```sh
jihoop build nvme --offline -O3 -- --inbox root/examples/project -display none
```

그래픽 콘솔을 쓰려면 `-display none`을 빼세요. 호스트 프로젝트가 필요
없으면 `--inbox`와 그 뒤의 경로를 빼면 됩니다. 처음 실행할 때
`out/nvme.img`에 64 MiB 전용 이미지를 만듭니다. 다음 빌드부터는 이미지를
재사용하고 `out/nvme/`의 읽기 전용 부팅 파일만 교체합니다. `root/work`는
비워 두세요. [studio 디스크](studio.md)인 `out/work.img`는 독립적으로 유지됩니다.

## 저장, 재부팅, 내보내기

`jihoox>`에서 부팅 아카이브에 넣은 [예제 프로젝트](../../root/examples/project)를
복사하고 빌드합니다. [호스트 프로젝트 가져오기 규칙](studio.md#호스트에서-프로젝트-가져오기)이
그대로 적용됩니다. 게스트에서 수정해도 호스트 프로젝트는 그대로 남습니다.

```jihoop
jihoox.copy("/inbox", "/work/demo")
jihoox.test("/work/demo")
jihoox.build("/work/demo")
jihoox.run("/work/demo/out/bin/answer")
jihoox.disk()
jihoox.sync()
jihoox.shutdown()
```

프로그램이 `The answer is 42`를 출력합니다. `Saved /work`와 세대 번호가
표시된 것을 확인하고 종료 질문에 **y**와 Enter를 입력하세요.
같은 커널과 아카이브로 다시 부팅하려면 다음 명령을 실행하세요.

```sh
jihoop build resume --offline -- --nvme -display none
```

`jihoox.run("/work/demo/out/bin/answer")`를 다시 실행해 보세요.
`jihoox.edit("/work/main.jhp")`로 파일을 만들고 **Ctrl+S**를 누르면 RAM에 저장됩니다.
**Esc**로 나온 뒤 **`jihoox.sync()`**를 입력하면 `/work` 전체를 디스크에 저장합니다.
해당 파일에 쓰는 작업이 있다면 끝날 때까지 기다리세요. **`jihoox.disk()`**로 변경
여부와 사용량을 확인할 수 있습니다. 정상 상태에서 변경 없이 `jihoox.sync()`를
반복해도 직전 세대가 유지됩니다. **종료할 때 자동으로 저장하지 않습니다.**

**QEMU를 끈 상태에서 `out/nvme.img`를 `out/` 밖에 백업하세요.**
특히 빌드 결과물을 정리하기 전에는 꼭 백업해 두세요. 게스트를 종료한 뒤
최신 정상 세대나 그 직전 세대를 내보내려면 각각 다음 명령을 씁니다.

```sh
jihoop build extract --offline -- --nvme
jihoop build extract --offline -- --nvme previous
```

내보낼 때마다 `out/nvme-2/`처럼 세대 번호가 붙은 디렉터리를 새로 만듭니다.
같은 이름이 있다면 먼저 옮겨 두세요. 전체 트리를 검사한 뒤 호스트에 실행
권한을 뺀 파일을 만들고 원본 디스크 이미지는 그대로 둡니다.

## 용량과 복구

커널은 64 MiB [파일 시스템 힙](memory.md)에 작업 트리를 불러옵니다.
`/work` 아래의 이름, 빈 디렉터리, 파일 내용과 권한을 보존합니다.
`/work` 자체는 이동하거나 지울 수 없습니다. 그 아래에 최대 8,192개 항목을
저장할 수 있습니다. 이름은 255바이트, 절대 경로는 4,095바이트, 파일 하나는
16 MiB까지 지원합니다. 64바이트 이하의 파일은 목록에 바로 담습니다.
더 큰 파일은 각각 4 KiB 단위로 올림해 총 7,424블록(29 MiB)까지 저장합니다.
한도를 넘으면 기존 저장본은 유지됩니다. 일부 파일을 지우거나 `/work` 밖으로
옮긴 뒤 다시 저장하세요.

[파일 시스템](../../src/fs/disk.jhp)은 최신 세대부터 검사합니다. 헤더, 목록,
데이터가 손상되면 온전한 이전 세대를 불러올 수 있습니다. 복구 후에는
파일을 확인하고 이미지를 백업한 뒤 `jihoox.sync()`를 실행하면 별도 사본을 만듭니다.
두 세대가 바뀌지 않은 블록을 공유하므로 공유 블록이 손상되면 두 세대 모두
영향을 받을 수 있습니다. 체크섬은 손상을 감지합니다. 신뢰하는 이미지를 사용하세요.

두 루트 모두 검사를 통과하지 못하거나 장치 오류 또는 메모리 부족이
발생하면 디스크를 연결하지 않고 RAM에서 계속 실행합니다. 사용 중 입출력에
실패하면 재부팅할 때까지 추가 저장을 막습니다. 이미지를 보존하고
`extract`로 확인하세요. 게스트는 디스크를 포맷하지 않습니다.

## 드라이버와 디스크 형식

`nvme` 아카이브로 부팅할 때만 [폴링 드라이버](../../src/drivers/nvme.jhp)를
사용합니다. 펌웨어에서 제어권을 넘겨받은 뒤 PCI 슬롯 `00:0a.0`, 컨트롤러
일련번호 `JIHOOX-DISK-V1`, 네임스페이스 1과 정확한 용량을 확인합니다.
논리 블록 크기는 512바이트와 4 KiB를 지원합니다. 고정한 DMA 버퍼를 통해
한 번에 명령 하나를 처리합니다. 최대 전송량은 64 KiB와 장치 한도 중 작은
값입니다. 동기 저장 중에는 커널 잠금을 유지합니다. 프로그램은 기존 파일
API를 사용합니다. 현재는 파티션 테이블이 없는 전용 네임스페이스를 쓰며
QEMU에서만 검증했습니다.

QEMU 8.2는 일반 NVM 명령 지원과 관리 전용 모드를 동시에 표시합니다.
이 조합은 [확인한 PCI ID, NVMe 버전과 장치 기능 레지스터 값](../../src/drivers/nvme/layout.jhp)이
모두 일치할 때만 허용합니다. 디스크는 위와 같은 검사를 거칩니다.
파일을 저장하기 전에 부팅 기록에 `[ok] NVMe workspace mounted at /work`가
나타나는지 확인하세요.

| 4 KiB 블록 번호 | 내용 |
| --- | --- |
| 0 | 고정 서명 `JXDISK01`, 디스크 구성과 CRC-32 |
| 1과 2 | 홀수 세대와 짝수 세대의 `JXROOT01` 저장 기록 |
| 3 | 예약 영역 |
| 4–769와 770–1,535 | 각 세대의 파일 목록 |
| 1,536–16,383 | 변경할 때 새로 할당하는 데이터 블록 |

모든 정수는 부호 없는 32비트 리틀 엔디언입니다. 저장 기록에는 세대 번호,
항목 수, 루트 모드, 목록 길이, 데이터 블록 수, 목록과 헤더의 CRC-32가
들어갑니다. 목록은 부모부터 깊이 우선으로 순회하며 형제는 이름의 바이트
순으로 정렬합니다. 각 항목에는 부모 번호(`/work`는 0), 이름 길이, 모드,
파일 크기와 이름을 기록한 뒤 파일 내용이나 블록 주소와 CRC-32 쌍을 적습니다.
마지막 블록의 남은 부분은 0으로 채웁니다.

저장할 때 현재 세대의 블록을 보호하면서 바뀐 데이터와 반대편 목록을 쓰고
플러시합니다. 이어 새 루트를 쓰고 다시 플러시합니다. 전체 파일을 한 번에
교체할 수 있는 여유 공간을 남깁니다. [할당 증명](../../src/fs/disk/blocks.jhp)은
사용 중인 블록을 건너뛰고 중복 할당을 거부하는 성질을 다룹니다.
장치 동작과 복구는 호스트 테스트와 QEMU 부팅 다섯 번으로 따로 검사합니다.

```sh
jihoop test --offline -O3 pci/nvme nvme disk media/nvme media/nvme_extract
jihoop test --offline -O3 memory_proof/transfer memory_proof/disk
jihoop test --offline -O3 interactive/nvme
```
