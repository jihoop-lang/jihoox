# Jihoox 창 만들기

[English](../window.md) · [SDK](sdk.md) · [그래픽](graphics.md) · [데스크톱](desktop.md)

[Mosaic 예제](../../root/examples/mosaic.jhp)는 16 × 12 격자에 그림을
그립니다. 화살표나 마우스로 칸을 선택하세요. **Space** 또는 왼쪽 버튼은
칠하기, **Backspace** 또는 오른쪽 버튼은 지우기입니다. **Esc**로 닫으면
그림은 사라집니다.

그래픽 화면이 있는 기본 이미지에서 `jihoox.run("/examples/mosaic.jhp")`를
입력해 보세요. 같은 실행 파일을 두 가지 방식으로 사용하려면 [데스크톱
이미지](desktop.md)로 부팅하고 `jihoox>`에서 아래 식을 한 줄씩 실행하세요.
첫 줄에서 한 번만 컴파일합니다.

```jihoop
jihoox.launch("/bin/jihoop", ["build", "--offline", "--static-safety", "--services", "console,clock,tasks", "/examples/mosaic.jhp", "-o", "/tmp/mosaic"])
jihoox.run("/tmp/mosaic")
jihoox.launch("/bin/jwc", ["--", "/tmp/mosaic"])
```

JWC에서 몇 칸을 칠한 뒤 **Ctrl+G** 다음 **M**으로 최대화하세요. 격자 크기가
바뀌어도 칠한 칸은 유지됩니다. **Ctrl+G** 다음 **W**로 창을 닫고, 빈
데스크톱에서 **Ctrl+G** 다음 **Q**로 돌아오세요. `jihoox.jem_ko("/examples/mosaic.jhp")`로
소스를 열어 `INK` 색상을 바꾸고 저장한 뒤 다시 빌드해 보세요. 호스트에서도
기본 [SDK](sdk.md)만으로 빌드할 수 있습니다.

## 이벤트 처리

`import jihoox.window as win`으로 모듈을 불러옵니다. UI 스레드 하나에서
0으로 초기화한 `win.Window` 값을 관리하세요. `win.open(&w, "Mosaic")`이
성공하면 `w.width`와 `w.height`에 픽셀 단위 크기가 들어갑니다.
`defer win.close(&w)`로 닫기를 예약하세요. 픽셀을 별도 버퍼에 그리고
`win.present(&w, pixels)`로 처음 한 번 전체를 전송하세요.

`win.next(&w, &e, timeout_ms)`는 이벤트를 받으면 1, 시간이 지나면 0,
실패하면 음수 오류 코드를 돌려줍니다. 0으로 즉시 확인하고 -1로 계속
기다릴 수 있습니다.

| 이벤트 | 처리 방법 |
| --- | --- |
| `win.KEY`, `win.POINTER` | [그래픽 입력](graphics.md)과 필드가 같습니다. 끄는 동안 창 밖으로 나갈 수 있으니 인덱스를 계산하기 전에 좌표를 확인하세요. |
| `win.RESIZE` | 이미 너비와 높이가 바뀌었습니다. 문서 상태는 유지하면서 픽셀 버퍼를 교체하고 새 크기로 전체 화면을 그리세요. |
| `win.FOCUS` | `e.key`가 1이면 활성 창, 0이면 비활성 창입니다. |
| `win.CLOSE` | 앱이 종료하거나 취소하거나 사용자에게 저장 여부를 물어봅니다. |

일부만 바뀌면 `win.damage(&w, pixels, stride, x, y, width, height)`를
호출하세요. 전체 버퍼를 넘기고 행 간격은 픽셀 단위로 지정합니다. 부모가
있는 창은 크기가 바뀐 뒤 첫 갱신에서 전체를 보냅니다. `win.title(&w, value)`는
최대 256바이트의 UTF-8 한 줄로 창 제목을 바꿉니다. `win.direct(&w)`가
참일 때만 포인터를 직접 그리세요.

## 화면 소유권

[클라이언트](../../src/sdk/window.jhp)는 먼저 전경 [화면](graphics.md)을
요청합니다. 소유권을 얻으면 직접 화면에 그립니다. 권한이 거부되면
3초 안에 부모가 보내는 첫 크기 설정을 받을 수 있습니다. 이때는 부모가
화면을 소유하고 입력을 분배합니다.
[Jway](https://github.com/jihoop-lang/jway/blob/main/docs/ko/jihoox.md)가 자식의
사각형을 조립하고 JWC가 창을 배치합니다. 두 방식 모두 지원하려면
`console,clock,tasks`를 요청하세요.

[메시지 형식](../../src/sdk/window_protocol.jhp)은 사용자 공간에서 처리합니다.
[링크](link.md)는 방향마다 크기가 제한된 패킷 한 개를 보관합니다.
크기를 바꿀 때마다 일련번호가 증가합니다. 입력과 화면 갱신에는 해당
일련번호가 붙습니다. 픽셀 패킷에는 64바이트 헤더와 최대 16,368픽셀이
온전한 행 단위로 들어갑니다. 부모는 입력을 보내는 중에도 화면 갱신을
계속 읽어야 합니다. 송신 큐가 차면 클라이언트는 최대 5초간 기다립니다.
전송이 실패하면 세션을 종료하세요. 일부만 받은 새 프레임은 표시하지 마세요.

`jihoop test --offline -O3 window`로 메시지를 검사합니다. 데스크톱 패키지를
받은 뒤 `jihoop test --offline -O3 --timeout-ms 600000 desktop/boot`를
실행하면 Jihoox 안에서 Mosaic을 빌드하고 두 경로로 한 칸을 칠한 뒤 VGA
픽셀을 검사합니다. 그래픽 장치가 없는 부팅도 확인합니다.
