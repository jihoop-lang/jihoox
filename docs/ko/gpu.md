# GPU에 첫 명령 보내기

[English](../gpu.md) · [작업 공간](workspace.md) · [프레임버퍼](framebuffer.md) · [USB 부팅](usb.md)

Jihoox 프롬프트에서 `:gpu`를 실행하면 PCI 그래픽 장치와 검증에 성공한
횟수가 나옵니다. `:system`에서도 같은 내용을 볼 수 있습니다. VirGL이나
실험용 직접 제어 드라이버는 `:gpu test`로, [QEMU에서 AMD 명령을 보내는 경로](#qemu에서-rx-9060-xt-사용하기)는
`:gpu sdma`로 검사합니다. 명령, 주소, 크기와 색은 커널이 정합니다. 평소
콘솔을 그리는 일은 계속 CPU가 맡습니다.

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
jihoop test --offline -O3 virgl/fill_copy
jihoop build gpu --offline -O3 -- virgl
```

`jihoop test`는 두 가지 색 조합과 수식 계산, 정상 종료까지 확인합니다.
마지막 명령은 **시리얼 콘솔**로 부팅합니다. 같은 터미널에서 `:gpu`와
`:gpu test`를 차례로 실행하세요. 마칠 때는 `:shutdown`을 입력한 뒤
`y`로 확인합니다. 부팅 명령 끝에 `-vga none`을 붙이면 게스트에
프레임버퍼가 없어도 채우기와 복사가 동작하는지 확인할 수 있습니다.

Jihoox는 QEMU 기본 BAR4 구성을 쓰는 보조 [VirtIO GPU](https://docs.oasis-open.org/virtio/virtio/v1.2/virtio-v1.2.html)를
`00:0b.0`에서 찾습니다. [렌더러](../../src/drivers/virtio_gpu/virgl.jhp)는
64 × 16 크기의 BGRA8 텍스처 두 개를 만들고
[VirGL 명령](https://android.googlesource.com/platform/external/virglrenderer/+/e2d45bd07834e5a4a8e93cedb863f8eb4cf7c39c/src/virgl_protocol.h)을
보냅니다. 완료 신호를 확인하고 한 페이지를 읽어 온 뒤 프롬프트에 돌아오기
전에 자원을 정리합니다. 명령 전송 중 실패하면 재부팅할 때까지 검사를
중단합니다. 기본 VGA나 2D 전용 VirtIO 장치만 있으면
`No supported GPU command engine.`이 나옵니다.

소프트웨어 렌더러로도 픽셀 검사는 통과할 수 있습니다. 실물 GPU에서 작업이
실행됐는지 확인하려면 명령 전후에 QEMU 프로세스의 `/proc/<pid>/fdinfo/`에서
[DRM 클라이언트 통계](https://docs.kernel.org/gpu/drm-usage-stats.html)를 비교하세요.
`drm-pdev`와 `drm-client-id`가 같은 항목은 한 번만 셉니다. RX 9060 XT에서
`-vga none`으로 검사했을 때 `:gpu`를 실행해도 `drm-engine-gfx` 값은
그대로였고 두 번의 `:gpu test`에서 각각 증가했습니다. 이 실행에서는 호스트의
Linux 드라이버가 GPU를 관리합니다.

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

자동 검사는 SDMA, VirGL, SDMA 순서로 실행합니다.
[부팅 도구](../../tools/media.jhp)는 기존 대화형 이미지에
`virtio-gpu-gl-pci,addr=0xb,blob=on,hostmem=64M,drm_native_context=on` 장치를
연결합니다. 같은 터미널에서 시리얼 프롬프트가 열립니다. `:gpu`에
`AMDGPU DRM   RX 9060 XT   1002:7590 rev c0`가 표시되는지 확인하세요.
이 줄이 없으면 `:gpu sdma`는 작업을 보내지 않습니다.
마칠 때는 `:shutdown`을 입력한 뒤 `y`로 확인하면 컨텍스트를 해제하고 종료합니다.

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
- 앞서 설명한 DRM 통계에서 두 엔진의 클라이언트를 따로 확인합니다. RX 9060 XT에서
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
실기에서 확인한 범위는 이 카드 한 장과 해당 화면 구성입니다.

다시 검사하려면 모니터를 Radeon에 연결하고 다음 순서로 진행하세요.

1. `:gpu`를 실행하고 `1002:7590 rev c0`과 `LSDMA 7.0 candidate`를 찾습니다.
   부팅과 장치 목록 조회는 AMD 제어 레지스터를 건드리지 않습니다.
2. `:gpu probe`로 화면 설정을 읽습니다. 화면이 일치할 때만 LSDMA 엔진의
   상태를 읽으며 GPU 명령은 보내지 않습니다. `skipped`가 나오면 GOP와
   HUBP 줄이 모두 보이도록 결과를 촬영하세요.
3. `LSDMA probe ready`가 나오면 `:gpu test`로 채우기와 복사를 요청합니다.
   이때 하드웨어 상태를 다시 확인합니다. 성공하면
   `[ok] LSDMA 7.0 fill + copy`와 128픽셀을 검증했다는 문구가 나옵니다.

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
엔진 상태를 읽기 전에 멈춘 것입니다. `:gpu test`도 검사를 건너뛸 때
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

GPU 없이 검사하려면 `jihoop test --offline -O3 amdgpu sdma renderer pci framebuffer/swatch workspace/gpu`를
실행하세요. 2D 전용 QEMU 장치는 `jihoop test --offline -O3 interactive/gpu`로 확인합니다.
