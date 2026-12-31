# GPU 콘솔 가속과 진단

[English](../gpu.md) · [작업 공간](workspace.md) · [프레임버퍼](framebuffer.md) · [USB 부팅](usb.md)

Jihoox는 CPU로 콘솔을 그리며 부팅합니다. `jihoox.gpu()`나 `jihoox.system()`을 실행하면
현재 콘솔 드라이버, PCI 그래픽 장치와 검증에 성공한 횟수가 나옵니다.
GPU에 보낼 명령, 주소, 크기와 색은 커널이 정합니다.

## 콘솔 가속 사용하기

[QEMU VirGL](#linux에서-virgl-사용하기) 또는
[RX 9060 XT 실험용 드라이버](#rx-9060-xt-직접-제어-실험하기)를 사용합니다.
실기에서는 작업을 먼저 저장하고 `jihoox.gpu_probe()`를 실행해
`LSDMA probe ready`가 나오는지 확인하세요.

```text
jihoox.gpu_scroll(true)
jihoox.clear()
:help ko
:help
jihoox.gpu()
jihoox.gpu_scroll(false)
```

`jihoox.gpu_scroll(true)`은 채우기와 복사 검증을 통과해야 가속을 켭니다. 실기에서는 켤
때마다 검사하고 VirGL에서는 통과한 기록이 없을 때 검사합니다.
`Console   LSDMA 7.0` 또는 `Console   VirGL`이 나오면 GPU가 제목 표시줄의
배경을 채우고, 본문 화면을 지우고, 출력이 늘어날 때 기존 줄을 위로 옮깁니다.
글자, 커서, 편집기의 텍스트는 CPU가 그립니다. Page Up으로 지난 출력을
보는 동안에는 화면이 따라 올라가지 않습니다.

`GPU fills`는 스크롤로 드러난 영역까지 포함해 GPU가 채우기를 마친 횟수입니다.
이 중 기존 줄을 복사한 횟수가 `scrolls`입니다. 여러 줄은 한 번에 옮길
수 있고 화면 전체가 바뀌면 채우기만 합니다. 횟수는 재부팅할 때까지 누적됩니다.
`jihoox.gpu_scroll(false)`를 실행해도 화면과 이전 출력은 유지됩니다. 프레임버퍼가 없으면
진단만 사용할 수 있습니다. 화면 구성이 맞지 않거나 처음 검사에 실패하면
가속이 켜지지 않습니다.

## 채우기와 복사 검증하기

VirGL이나 실험용 직접 제어 드라이버는 `jihoox.gpu_test()`로,
[QEMU에서 AMD 명령을 보내는 경로](#qemu에서-rx-9060-xt-사용하기)는
`jihoox.gpu_sdma()`로 검사합니다.

아래 측정 기록에는 같은 API를 호출하는 짧은 별칭이 나옵니다.

```text
jihoox> :gpu test
[ok] VirGL fill + copy   1024 pixels verified   #80baff #58e4c4
jihoox> :gpu test
[ok] VirGL fill + copy   1024 pixels verified   #58e4c4 #80baff
```

GPU가 두 영역을 서로 다른 색으로 채우고 첫 영역의 일부를 두 번째 영역의
가운데 절반에 복사합니다. 성공할 때마다 다음 검사의 두 색이 바뀝니다.
Jihoox는 픽셀을 읽어 검증한 뒤 한 줄을 제목 표시줄에 확대해 보여 줍니다.
다음 명령을 입력하면 원래 제목이 돌아옵니다. COM1에도 결과가 출력됩니다.

![Jihoox에서 두 번 검사한 화면. 민트색 양쪽 가장자리 사이에 파란 띠가 있습니다.](../gpu.png)

## Linux에서 VirGL 사용하기

[워크스페이스 설정](../../README.ko.md#워크스페이스에서-부팅하기)을 마치고
EGL과 virglrenderer를 지원하는 [QEMU](https://www.qemu.org/docs/master/system/devices/virtio/virtio-gpu.html)를
준비하세요. 아래 PCI 주소는 사용하려는 GPU에 맞게 바꿉니다. 해당 DRM 렌더
노드에 접근할 수 있어야 합니다.

```sh
export JIHOOX_RENDER_NODE=/dev/dri/by-path/pci-0000:03:00.0-render
jihoop test --offline -O3 virgl/fill_copy virgl/console
jihoop build gpu --offline -O3 -- virgl
```

`jihoop test`는 두 가지 색 조합, 콘솔 스크롤, CPU 전환과 가속 재시작,
수식 계산, 정상 종료까지 확인합니다. 마지막 명령은 **시리얼 콘솔**로
부팅합니다. 같은 터미널에서 위의 가속 명령을 실행해 보세요. 마칠 때는
`jihoox.shutdown()`을 입력한 뒤 `y`로 확인합니다. 부팅 명령 끝에 `-vga none`을
붙여도 프레임버퍼 없이 `jihoox.gpu_test()`를 실행할 수 있습니다.

Jihoox는 QEMU 기본 BAR4 구성을 쓰는 보조 [VirtIO GPU](https://docs.oasis-open.org/virtio/virtio/v1.2/virtio-v1.2.html)를
`00:0b.0`에서 찾습니다. 자체 검사에서 [렌더러](../../src/drivers/virtio_gpu/virgl.jhp)는
64 × 16 크기의 BGRA8 텍스처 두 개를 만들고
[VirGL 명령](https://android.googlesource.com/platform/external/virglrenderer/+/e2d45bd07834e5a4a8e93cedb863f8eb4cf7c39c/src/virgl_protocol.h)을
보냅니다. 완료 신호를 확인하고 한 페이지를 읽어 온 뒤 프롬프트에 돌아오기
전에 자원을 정리합니다. 명령 전송 중 실패하면 재부팅할 때까지 검사를
중단합니다. 기본 VGA나 2D 전용 VirtIO 장치만 있으면
`jihoox.gpu_test()`에서 `No supported GPU command engine.`이 나옵니다.

[콘솔](../../src/drivers/virtio_gpu/scanout.jhp)은 별도 컨텍스트와 화면 크기의
텍스처 두 개를 씁니다. 한 줄 끝에 여백이 없는 BGRA 화면에서 가로와 세로가
각각 4096픽셀 이하이고 전체 크기가 32MiB 이하여야 합니다. CPU가 수정한 줄
중 복사에 필요한 부분을 올린 뒤 GPU가 임시 화면을 지우고 남길 줄을 복사합니다.
완료 신호를 받고 픽셀을 검사하면 CPU가 결과를 기존 VGA 화면에 복사합니다.
이 전송 비용 때문에 짧은 스크롤은 CPU로 그릴 때보다 느릴 수 있습니다.
`jihoox.gpu_scroll(false)`는 텍스처와 컨텍스트를 해제한 뒤 화면 한 장 크기의 RAM을
반환합니다. 전송이 실패하면 해당 메모리를 계속 확보해 두고 재부팅할
때까지 VirGL을 중단합니다. 뒤늦게 도착한 결과도 전용 RAM에만 기록되므로
그동안 CPU가 화면을 복구할 수 있습니다.

소프트웨어 렌더러로도 픽셀 검사는 통과할 수 있습니다. 실물 GPU에서 작업이
실행됐는지 확인하려면 명령 전후에 QEMU 프로세스의 `/proc/<pid>/fdinfo/`에서
[DRM 클라이언트 통계](https://docs.kernel.org/gpu/drm-usage-stats.html)를 비교하세요.
`drm-pdev`와 `drm-client-id`가 같은 항목은 한 번만 셉니다. RX 9060 XT에서
`-vga none`으로 검사했을 때 `:gpu`를 실행해도 `drm-engine-gfx` 값은
그대로였고 두 번의 `:gpu test`에서 각각 증가했습니다. 이 실행에서는 호스트의
Linux 드라이버가 GPU를 관리합니다. VGA를 켠 상태에서는 가속을 끈 경우와
켠 경우에 각각 `jihoox.clear()`와 여러 페이지의 출력을 비교하세요. 가속을 켤 때
실행하는 자체 검사는 측정에서 제외합니다.

## QEMU에서 RX 9060 XT 사용하기

[DRM 네이티브 컨텍스트](https://www.qemu.org/docs/master/system/devices/virtio/virtio-gpu.html)를
켜면 Jihoox가 직접 [SDMA 7.0 명령 패킷](../../src/drivers/amdgpu/sdma.jhp)을 만듭니다.
Linux의 `amdgpu`가 메모리를 관리하고 GPU에 작업을 배정합니다. 호스트는 계속
화면을 출력합니다. 실험 중 같은 GPU를 쓰는 다른 프로그램에도 영향이 갈 수
있으므로 작업을 먼저 저장하고 신뢰하는 게스트에서만 사용하세요.

[워크스페이스 설정](../../README.ko.md#워크스페이스에서-부팅하기)을 마치고 아래 주소를
Radeon의 렌더 노드로 바꾸세요. 확인한 환경은 QEMU 11.1.4와
`-Dplatforms=egl -Ddrm-renderers=amdgpu-experimental`로 빌드한
virglrenderer 1.3.0입니다. VirGL을 지원하는 배포판 패키지에도 AMD 렌더러가
빠져 있을 수 있습니다. 직접 빌드할 때는 Meson 설정 요약에서 `drm-amdgpu`가
켜졌는지, QEMU가 해당 라이브러리를 불러오는지 확인하세요.

```sh
export JIHOOX_RENDER_NODE=/dev/dri/by-path/pci-0000:03:00.0-render
jihoop test --offline -O3 drm/sdma
jihoop build gpu --offline -O3 -- sdma
```

자동 검사는 SDMA와 VirGL을 차례로 검사하고 VirGL 콘솔 가속을 켠 채
SDMA를 다시 검사합니다.
[부팅 도구](../../tools/media.jhp)는 기존 대화형 이미지에
`virtio-gpu-gl-pci,addr=0xb,blob=on,hostmem=64M,drm_native_context=on` 장치를
연결합니다. 같은 터미널에서 시리얼 프롬프트가 열립니다. `jihoox.gpu()`에
`AMDGPU DRM   RX 9060 XT   1002:7590 rev c0`가 표시되는지 확인하세요.
이 줄이 없으면 `jihoox.gpu_sdma()`는 작업을 보내지 않습니다.
마칠 때는 `jihoox.shutdown()`을 입력한 뒤 `y`로 확인하면 컨텍스트를 해제하고 종료합니다.

```text
jihoox> :gpu sdma
[ok] AMD SDMA 7.0 fill + copy   128 pixels verified   #80baff #58e4c4
jihoox> :gpu sdma
[ok] AMD SDMA 7.0 fill + copy   128 pixels verified   #58e4c4 #80baff
```

![한 번 부팅한 Jihoox에서 AMD SDMA 세 번과 VirGL 한 번을 실행한 화면](../sdma.png)

- QEMU는 제어 레지스터를 BAR2에 배치합니다. Jihoox는 64MiB BAR4 영역에서
  4KiB 페이지 세 개만 매핑합니다. 첫 페이지는 [AMDGPU 프로토콜](https://gitlab.freedesktop.org/virgl/virglrenderer/-/blob/1.3.0/src/drm/amdgpu/amdgpu_virtio_proto.h)
  응답에 씁니다. 픽셀 페이지와 명령 페이지에만 GPU 가상 주소를 할당합니다.
- [드라이버](../../src/drivers/virtio_gpu/amd.jhp)가 DRM 기능 정보와 실제
  컨텍스트에서 각각 장치를 확인합니다. SDMA 7.0의 0번 링이 필요합니다.
  [SDMA 명령 형식](https://gitlab.freedesktop.org/mesa/mesa/-/blob/main/src/amd/common/ac_cmdbuf_sdma.c#L194-260)에
  맞춰 256바이트 채우기 두 번과 128바이트 복사 한 번을 요청합니다. VirtIO와
  AMD 양쪽의 완료 신호를 받은 뒤 128픽셀이 예상과 일치하고 나머지 896개 값과
  명령 버퍼의 32개 워드가 그대로인지 검사합니다. 실패하면 해당 메모리를
  유지하고 재부팅할 때까지 추가 SDMA 작업을 막습니다.
- 앞서 설명한 DRM 통계에서 두 엔진의 클라이언트를 따로 확인합니다.
  RX 9060 XT에서 콘솔 가속을 껐을 때
  `:gpu sdma`는 `drm-engine-dma`만, `:gpu test`는 `drm-engine-gfx`만
  증가했습니다. `:gpu` 조회 때는 두 수치가 그대로였습니다. `-vga none`으로
  프레임버퍼를 끈 상태에서도 SDMA 검사는 동작합니다.

## RX 9060 XT 직접 제어 실험하기

**Jihoox가 실제 RX 9060 XT에서 채우기와 복사를 검증했습니다.**
[USB로 부팅](usb.md)한 PC에서 그래픽카드의 PCI 주소는 `03:00.0`,
장치 ID와 리비전은 `1002:7590 rev c0`이었습니다. 첫 시도에서는 화면 검사
단계에서 멈췄습니다. 검사 방식을 수정한 뒤 HUBP0이 펌웨어 프레임버퍼와
일치했고 LSDMA 7.0 검사를 통과했습니다.

```text
jihoox> :gpu probe
LSDMA probe ready   commands 0   status 0x90000000
GOP   GPU 0x008000000000   pitch 2560 px
HUBP0   match
jihoox> :gpu test
[ok] LSDMA 7.0 fill + copy   128 pixels verified   #80baff #58e4c4
```

`commands 0`은 읽기 전용 진단 결과입니다. 이어서 실행한 `:gpu test`는
채우기 두 번과 복사 한 번을 요청하고 결과를 검증한 뒤 원래 픽셀을 복구했습니다.
화면 위의 파랑·민트·파랑 띠는 검증한 결과를 확대한 모습입니다.
이 실기 기록은 그래픽카드 한 장에서 실행한 진단 결과입니다. 콘솔 가속은
해당 2560 × 1440 화면 구성을 재현한 모의 장치에서 검사했습니다.

다시 검사하려면 모니터를 Radeon에 연결하고 다음 순서로 진행하세요.

1. `jihoox.gpu()`를 실행하고 `1002:7590 rev c0`과 `LSDMA 7.0 candidate`를 찾습니다.
   부팅과 장치 목록 조회는 AMD 제어 레지스터를 건드리지 않습니다.
2. `jihoox.gpu_probe()`로 화면 설정을 읽습니다. 화면이 일치할 때만 LSDMA 엔진의
   상태를 읽으며 GPU 명령은 보내지 않습니다. `skipped`가 나오면 GOP와
   HUBP 줄이 모두 보이도록 결과를 촬영하세요.
3. `LSDMA probe ready`가 나오면 `jihoox.gpu_test()`로 채우기와 복사를 요청합니다.
   이때 하드웨어 상태를 다시 확인합니다. 성공하면
   `[ok] LSDMA 7.0 fill + copy`와 128픽셀을 검증했다는 문구가 나옵니다.
4. [콘솔 가속](#콘솔-가속-사용하기)을 시험하려면 `jihoox.gpu_scroll(true)`을 실행하세요.
   다시 진단할 때 프롬프트의 스크롤까지 CPU로 처리하려면 먼저 `jihoox.gpu_scroll(false)`로
   가속을 끄세요.

아래 모의 검사에서는 펌웨어가 지정한 한 줄의 길이인 2560픽셀과 출력 경로에
설정된 2048픽셀이 다릅니다. 피치 레지스터에는 픽셀 수에서 1을 뺀 값이 들어갑니다.

```text
GOP   GPU 0x008000000000   pitch 2560 px
HUBP0   pitch   @eb1c   raw 000007ff   mask 0000ffff   want 000009ff
```

HUBP 줄마다 해당 출력 경로에서 처음으로 맞지 않은 항목이 나옵니다.
숫자는 순서대로 BAR5 기준 바이트 위치, 레지스터 원본 값, 검사할 비트의
마스크, 마스크를 적용한 뒤의 기대값이며 모두 16진수입니다. 레지스터에
접근할 수 없을 때는 `ffffffff`가 나올 수 있습니다. `status`가 없으면
엔진 상태를 읽기 전에 멈춘 것입니다. `jihoox.gpu_test()`도 검사를 건너뛸 때
같은 정보를 표시합니다.

- [Navi 44 검사](../../src/drivers/amdgpu/navi44.jhp)는 펌웨어 프레임버퍼
  전체가 BAR0의 첫 256MiB에 있고 BAR5가 할당돼 있는지 확인합니다. 메모리
  컨트롤러, CPU가 접근하는 영역과 실제 출력 중인 화면이
  [GPU VMID 0](https://docs.kernel.org/gpu/amdgpu/driver-core.html#amdgpu-virtual-memory)에서
  같은 선형 비압축 32비트 픽셀 영역을 가리켜야 합니다.
  [DCN401 드라이버](https://github.com/torvalds/linux/blob/master/drivers/gpu/drm/amd/display/dc/hubp/dcn401/dcn401_hubp.c)의
  [화면 전환 검사](https://github.com/torvalds/linux/blob/master/drivers/gpu/drm/amd/display/dc/hubp/dcn20/dcn20_hubp.c)를
  따라 설정된 주소와 `EARLIEST_INUSE`를 펌웨어 화면 주소와 대조합니다.
  화면 전환이 대기 중이면 명령을 보내지 않습니다.
- [LSDMA 드라이버](../../src/drivers/amdgpu/lsdma.jhp)는
  [AMD의 PIO 절차](https://github.com/torvalds/linux/blob/master/drivers/gpu/drm/amd/amdgpu/lsdma_v7_0.c)에 따라
  첫 줄의 64~191번 픽셀에 256바이트 채우기 두 번과 128바이트 복사 한 번을
  요청합니다. 단계마다 양옆 한 픽셀까지 검사합니다. 엔진이 멈추고 대기열이
  빈 것을 확인하면 원래 픽셀을 복구하고 다시 읽어 봅니다. 장치가 응답하지
  않으면 해당 부분에 색이 남을 수 있습니다. 명령을 보낸 뒤 실패하면
  재부팅할 때까지 추가 검사를 막습니다. 이때 표시된 명령 수와 상태 값을
  기록하세요.
- 콘솔 가속은 펌웨어가 설정한 원래 화면에서 한 줄 끝에 여백이 없을 때
  동작합니다. 작업마다 출력 설정을 다시 확인하고 위에서 아래 순서로
  원본과 목적지가 겹치지 않게 나눠 복사합니다. 한 번에 최대 32MiB,
  명령 128개까지 처리하고 완료 대기 시간도 제한합니다. 실패하면 가속을
  중단합니다. 엔진이 멈춘 뒤에는 CPU가 저장된 글자로 화면을 복구합니다.
  쓰기가 아직 진행 중일 수 있으면 화면에 더 쓰지 않고 COM1을 유지합니다.

GPU 없이 검사하려면 `jihoop test --offline -O3 amdgpu sdma renderer pci framebuffer workspace/gpu`를
실행하세요. 2D 전용 QEMU 장치는 `jihoop test --offline -O3 interactive/gpu`로 확인합니다.
