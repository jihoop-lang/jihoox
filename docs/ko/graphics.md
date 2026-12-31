# Jihoox에서 그림 그리기와 입력 처리

[English](../graphics.md) · [콘솔](framebuffer.md) · [JX64](jx.md) · [SDK](sdk.md) · [창](window.md) · [데스크톱](desktop.md)

Jihoox 프롬프트에서 `jihoox.run("/src/examples/graphics.jhp")`를 실행하세요.
[색상 선택기](../../src/examples/graphics.jhp)는 처음에 팔레트를 그린 다음
선택 표시가 움직일 때 작은 사각형 두 곳만 다시 그립니다. 마우스나 방향키로
이동하고 Home과 End로 모서리까지 갈 수 있습니다. 클릭하거나 Enter 또는
Ctrl+S를 누르면 선택한 픽셀의 RGB 값이 기록됩니다. Esc로 돌아오면
터미널에서 값을 볼 수 있습니다.

앱이 직접 화면을 소유하는 방법은 아래 예제를 참고하세요.
Mosaic처럼 전체 화면과 JWC 창을 모두 지원하려면
[`jihoox.window`](window.md)를 사용하세요. JWC는 이 그래픽 API로 화면을
열고 자식의 픽셀과 포인터를 합성합니다.

## 응용 프로그램

게스트에서는 `jihoox.graphics`를 바로 가져오면 됩니다. 호스트에서는
Jihoox 저장소에서 `jihoop build sdk --offline`을 실행하고 `JIHOOP_LIB`를
`out/sdk/lib`의 절대 경로로 지정하세요. 이 예제는 콘솔 권한만 사용합니다.
`jihoop build --offline --target jihoox --services console tile.jhp -o tile`로
빌드할 수 있습니다.

```jihoop
import jihoox.graphics as gfx

fn main() -> i64 {
    var d = zeroed(gfx.Display)
    if gfx.open(&d) != 0 { println("No display available."); return 1 }
    defer gfx.release()
    var patch = zeroed([1024]u32)
    for i in 0..patch.len { patch[i] = 0xff32c8b8u32 }
    if gfx.blit(patch[..], 32, d.width / 2 - 16, d.height / 2 - 16, 32, 32) != 0 { return 2 }
    var e = zeroed(gfx.Event)
    while gfx.next(&e, -1) == 1 {
        if e.kind == gfx.KEY && e.key == gfx.ESCAPE { break }
    }
    0
}
```

콘솔에 연결된 포그라운드 프로세스만 화면을 열 수 있습니다. 텍스트
편집기와 그래픽 앱 중 하나가 화면을 독점합니다. 화면을 열면 검은색으로
지우고, 이후 터미널 출력은 계속 메모리에 기록합니다. `close()`로
터미널을 복구합니다. 반환값이 없는 `release()`는 `defer`에서 쓰면 됩니다.
프로그램 종료, 오류로 인한 중단, 실행 파일 교체 성공 시에도 터미널이
복구됩니다. 그래픽 앱이 멈추면 PS/2 또는 USB 키보드에서 **Ctrl+Alt+Esc**를
눌러 강제 종료할 수 있습니다. 저장하지 않은 작업은 사라집니다.

## 그리기

픽셀 하나는 `0x00RRGGBB` 순서의 `u32`입니다. 상위 바이트는 무시합니다.
원점은 왼쪽 위이고 X는 오른쪽으로, Y는 아래쪽으로 증가합니다. 위치, 크기,
행 간격은 픽셀 단위의 `i64`입니다. 세 함수 모두 `[]u32`를 빌려 쓰고
성공하면 0을 반환합니다. 호출이 끝나면 버퍼를 다시 쓸 수 있습니다.

| 호출 | 원본 |
| --- | --- |
| `present(pixels, width, height)` | (0, 0)에 그릴, 행 사이에 빈칸이 없는 프레임 |
| `damage(pixels, stride, x, y, width, height)` | 전체 프레임에서 화면과 같은 좌표의 사각형 |
| `blit(pixels, stride, x, y, width, height)` | 첫 픽셀을 (x, y)에 그릴 타일 |

화면 밖의 영역은 자동으로 잘립니다. (-2, 0)에 그릴 때 `blit`은 타일의
2번 열부터, `damage`는 프레임의 0번 열부터 보입니다. 보이는 부분이 없어도
성공입니다. 커널은 요청과 화면에 복사할 첫 픽셀부터 마지막 픽셀까지의
메모리를 먼저 확인합니다. 앱에 장치 주소를 노출하지 않습니다. CPU로
복사하며 페이지 전환이나 수직 동기화를 보장하지 않습니다.

## 입력

`next(&event, timeout_ms)`는 이벤트를 받으면 1, 시간이 지나면 0을
반환합니다. 0을 주면 즉시 확인하고 -1을 주면 계속 기다립니다. 양수는
`clock` 권한이 필요하며 10ms 타이머 단위로 올림합니다. 반환값이 1일
때만 이벤트를 읽으세요. 이벤트의 모든 필드는 `i64`입니다.

* **KEY**는 키 누름이나 반복입니다. `text`는 유니코드 스칼라 값 하나이며
  명령 키일 때는 0입니다. `key`는 같은 문자 값, Ctrl 조합의 영문 소문자
  또는 `BACKSPACE TAB ENTER ESCAPE LEFT RIGHT UP DOWN HOME END DELETE
  PAGE_UP PAGE_DOWN` 중 하나입니다. `mods`에서 `CTRL`과 `SHIFT`를
  검사하세요. Ctrl+S의 경우 `key == 's' as i64`, `text == 0`,
  `(mods & gfx.CTRL) != 0`입니다. PS/2와 USB 키보드는 미국식 배열입니다.
* **POINTER**는 화면 안의 절대 좌표 `x`, `y`, 현재 버튼 상태 `buttons`
  (왼쪽 1, 오른쪽 2, 가운데 4)와 휠 이동량 `wheel`(위쪽 음수, 아래쪽 양수)을
  전달합니다. 이전 버튼 상태와 비교해 누름과 놓기를 구별하세요. 포인터는
  화면 가운데에서 시작하며 앱이 직접 그립니다. PS/2 보조 포트의 3바이트
  마우스와 휠 장치 ID 3, 4를 지원합니다. 연속된 움직임은 합쳐질 수 있으며
  큐가 가득 차면 최신 상태를 남깁니다. USB 마우스는 지원하지 않습니다.

COM1은 한글과 보조 평면 문자를 포함한 UTF-8을 받습니다. 잘못된 입력은
버립니다. ESC 다음에 `[A`, `[B`, `[C`, `[D`, `[H`, `[F`를 보내면 차례로
위, 아래, 오른쪽, 왼쪽, Home, End입니다. 이때 `[` 대신 `O`도 가능합니다.
`[3~`, `[5~`, `[6~`는 Delete, Page Up, Page Down입니다. `[1;2D`는
Shift+왼쪽입니다. 보조 키 번호 2, 5, 6은 Shift, Ctrl, 두 키 모두를 뜻합니다.
`[Z`는 Shift+Tab입니다. Esc만 보내면 몇 차례 입력을 확인한 뒤 전달합니다.
CRLF는 Enter 한 번으로 처리합니다. Ctrl+S는 바이트 19입니다. 직렬 입력에서
8, 9, 10, 13은 Backspace, Tab, Enter로 처리하므로 일부 Ctrl 조합은
로컬 키보드가 필요합니다.

## 오류와 테스트

[SDK](../../src/sdk/graphics.jhp)는 [연산 번호, 레코드, 대기 시간](../../src/sdk/gfx_types.jhp)을
`0x4a580054`로 전달합니다. 권한이나 소유권이 없으면 -13, 접근할 수 없거나
정렬되지 않은 메모리는 -14, 화면 사용 중은 -16, 표시 장치 없음은 -19,
크기나 버퍼 길이, 연산, 대기 시간이 잘못됐을 때는 -22입니다.

`jihoop test --offline graphics input hid`로 호스트에서 테스트합니다.
QEMU와 OVMF가 있으면 `jihoop test --offline graphics_guest/display`로
VGA 픽셀을 읽어 확인하고 키보드, 마우스, COM1 입력과 오류 및 프로그램
교체 시 복구를 검사합니다. 그래픽 어댑터 없이 한 번 더 부팅합니다.
