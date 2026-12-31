# Jihoox 데스크톱

[English](../desktop.md) · [Jihoox API](sdk.md) · [그래픽](graphics.md) · [창](window.md) · [전용 콘솔](session.md)

Jihoox에서 **`jihoox.gui_ko()`**를 실행하면 JWC가 Jem과 시스템 정보를
나란히 엽니다. **Ctrl+G**를 눌렀다 놓고 **Enter**를 누르면 오른쪽 아래에
Jterm이 열립니다. 화면에 보이는 편집기, 시스템 정보, 터미널은 각각
별도의 JX64 프로세스입니다. 영문으로 시작하려면 `jihoox.gui()`를 쓰세요.

![QEMU에서 실행한 한글 JWC에 Jem, 시스템 정보와 Jihoop REPL을 실행 중인 Jterm이 나란히 열린 화면](../desktop.ko.png)

## 디스크를 받아 바로 실행하기

[데스크톱 디스크 받기 · 32 MiB](https://jihoop-lang.github.io/jihoox/download/jihoox-desktop.img) ·
[SHA-256](https://jihoop-lang.github.io/jihoox/download/jihoox-desktop.img.sha256) ·
[빌드한 소스 커밋](https://jihoop-lang.github.io/jihoox/download/source.txt)

x86-64 Linux에서 QEMU와 OVMF를 준비하세요. Ubuntu의 패키지 이름은
`qemu-system-x86`와 `ovmf`입니다. 새 디렉터리에 디스크와 검증 파일을
받고 아래 명령을 실행하세요. `OK`가 나온 뒤에 부팅하세요. 펌웨어 위치가
다르면 두 경로를 조정하세요.

```sh
sha256sum -c jihoox-desktop.img.sha256
qemu-system-x86_64 -machine q35,accel=tcg -cpu qemu64 -m 512M -smp 2 -nic none \
  -drive if=pflash,format=raw,readonly=on,file=/usr/share/OVMF/OVMF_CODE_4M.fd \
  -drive if=pflash,format=raw,snapshot=on,file=/usr/share/OVMF/OVMF_VARS_4M.fd \
  -drive if=virtio,format=raw,readonly=on,file=jihoox-desktop.img \
  -no-reboot -serial stdio -monitor none
```

QEMU는 부팅 디스크를 읽기 전용으로 엽니다. **기본 세션은 RAM에만
저장합니다.** 종료 후에도 남길 파일이 있다면 아래의 별도 작업 디스크를
사용하세요. 첫 화면은 Jihoop 코드를 입력할 수 있는 `jihoox>`입니다.

## 처음 쓰는 5분

1. `jihoox.fetch()`로 부팅한 컴퓨터의 정보를 보고 `jihoox.gui_ko()`로
   데스크톱을 여세요. `jihoox.has_desktop()`이 `false`이면 지금 쓰는
   기본 이미지에 데스크톱이 빠져 있습니다.
2. Jem에서 **Ctrl+B**를 누르세요. Jihoox의 `/bin/jihoop`이 편집 중인
   코드를 검사합니다. **Ctrl+P**는 명령 검색, **Ctrl+K**는 한영 전환,
   **Ctrl+S**는 저장입니다. 저장 전에 파일이 바뀌면 덮어쓰기를 멈춥니다.
3. **Ctrl+G** 다음 **Tab**으로 시스템 정보로 이동하세요. **Tab**은
   장치와 개요를 전환하고 **Space**는 실시간 갱신을 잠시 멈춥니다.
   마우스로 창 제목을 끌어 위치를 바꿀 수도 있습니다.
4. **Ctrl+G** 다음 **Enter**로 Jterm을 열고 `jihoop>`에 아래 세 줄을
   차례대로 입력하세요. 두 번째 줄의 답은 `42`입니다. **Ctrl+G** 다음
   **M**으로 창을 최대화해도 변수와 출력은 남습니다. Jterm의 한영 전환은
   **Ctrl+Shift+K**입니다. `:quit`으로 이 REPL을 끝냅니다.

   ```jihoop
   let six = 6
   six * six + six
   println("안녕하세요, Jihoox!")
   ```

5. **Ctrl+G** 다음 **W**로 각 창에 닫기를 요청하세요. 창을 모두 닫은
   뒤 **Ctrl+G** 다음 **Q**로 프롬프트에 돌아옵니다. 창이 남아 있을 때
   확인창에서 **Q**를 다시 누르면 저장하지 않은 편집 내용을 잃습니다.
   **Esc**로 취소할 수 있습니다. `jihoox.shutdown()`을 실행하고
   `y`로 확인하면 전원이 꺼집니다.

## 프로그램을 직접 실행하기

`jihoox>`에서 한 줄씩 실행하세요. 프로그램을 닫으면 종료 코드가 표시됩니다.

```jihoop
jihoox.jem_ko("/tmp/새 파일.jhp")
jihoox.jterm_ko()
jihoox.jsh_ko()
jihoox.launch("/bin/jterm", ["--ko", "--no-hold", "--", "/bin/jsh", "--ko"])
jihoox.launch("/bin/gallery", ["--ko"])
jihoox.run("/bin/compass")
jihoox.launch("/bin/jwc", ["--lang", "ko", "--studio", "/tmp/새 파일.jhp"])
```

- [Jem](https://github.com/jihoop-lang/jem/blob/main/docs/ko/jihoox.md)은 **Ctrl+Q**로 종료합니다. [Jterm](https://github.com/jihoop-lang/jterm/blob/main/docs/ko/jihoox.md)은 단독으로도 화면을 사용합니다.
- [Jsh](https://github.com/jihoop-lang/jsh/blob/main/docs/ko/jihoox.md)에서 `n=6; echo $((n * 7))`을 입력한 뒤 `exit 0`으로 돌아오세요. 전경 프로그램을 실행하며 파이프, 리다이렉션, 백그라운드 작업은 지원하지 않습니다.
- [Glyph Lab](https://github.com/jihoop-lang/tui/blob/main/docs/ko/jihoox.md)은 **Tab**으로 예문을 바꾸고 좌우 방향키로 유니코드 값을 살펴봅니다. **Q**로 종료합니다. COM1에서도 동작합니다.
- [Compass](https://github.com/jihoop-lang/canvas/blob/main/README.ko.md)는 마우스와 방향키로 움직이고 **Esc**로 닫습니다.
- [JWC 단축키와 창 배치](https://github.com/jihoop-lang/jwc/blob/main/docs/jihoox.ko.md)에서 작업 공간 이동, 분할, 창 크기 조절을 확인하세요.

## 소스에서 빌드하기

[호스트 준비](../../README.ko.md)를 마치고 Jihoox 저장소에서 실행하세요.
선택 앱을 내려받을 때만 Git과 네트워크가 필요합니다. 기본 커널,
컴파일러와 SDK에는 아래 패키지가 필요하지 않습니다.

```sh
jihoop -C desktop fetch --locked
jihoop build gui --offline -O3
```

위 화면처럼 넓게 보려면 마지막 명령 끝에
`-- -vga none -device VGA,xres=1680,yres=1050`을 붙이세요.

| 빌드 명령 | 결과 |
| --- | --- |
| `jihoop build desktop_sdk --offline -O3` | 앱 교차 빌드용 `out/desktop_sdk/lib` |
| `jihoop build desktop --offline -O3` | `out/desktop/EFI/BOOT`의 EFI와 JIHOOX.FS |
| `jihoop build desktop_image --offline -O3` | `out/jihoox-desktop.img`와 `.sha256` |
| `jihoop ci desktop --offline -O3` | 디스크 빌드, 그래픽과 직렬 부팅, 앱 재빌드 및 저장·재부팅 검사 |

`jihoox.run("/examples/desktop/rebuild.jhp")`를 실행하면 게스트 컴파일러가
[시작 파일](../../desktop/) 일곱 개를 임시 경로에 다시 빌드하고 `/bin`에
설치된 파일과 모든 바이트를 비교합니다. 기존 실행 파일은 보존합니다.
[잠금 파일](../../desktop/jihoop.lock)은 Git 커밋을 지정합니다.
[빌더](../../tools/desktop.jhp)는 Jihoox용 소스, 글꼴과 라이선스만 골라
설치합니다. 호스트와 게스트는 동일한 라이브러리로 앱을 빌드합니다.

## 전원을 꺼도 작업 보관하기

`jihoop build studio --offline -O3 -- --desktop`으로 [작업 디스크](studio.md)를
사용하세요. 디렉터리를 가져오려면 `--desktop` 뒤에 `--inbox 경로`를
추가하고 `jihoox.copy("/inbox", "/work/demo")`로 복사하세요.

1. `jihoox.jem_ko("/work/첫 앱.jhp")`를 실행하고 아래 한 줄을 적습니다.
2. **Ctrl+S**로 저장하고 **Ctrl+Q**로 닫습니다. `jihoox.sync()`가
   `true`를 돌려주는지 확인하고 `jihoox.shutdown()`으로 종료합니다.
3. 호스트에서 `jihoop build resume --offline`으로 재부팅하고
   `jihoox.run("/work/첫 앱.jhp")`로 실행합니다.

```jihoop
fn main() { println("안녕하세요") }
```

[다른 가상 NVMe 디스크](nvme.md)는 `jihoop build nvme --offline -O3 -- --desktop`,
재부팅은 `jihoop build resume --offline -- --nvme`입니다. `out/`을 지우기
전에 QEMU를 끄고 `out/work.img` 또는 `out/nvme.img`를 백업하세요.

## 화면과 입력의 범위

[Jihoox 그래픽](graphics.md)이 픽셀과 입력을 제공하고 [창](window.md)이
앱과 부모를 연결합니다. [Jway](https://github.com/jihoop-lang/jway/blob/main/docs/ko/jihoox.md)는
자식의 창을 합성하고 [GUI](https://github.com/jihoop-lang/gui/blob/main/docs/ko/jihoox.md)와
Canvas는 CPU로 그립니다. Linux의 Wayland와 Vulkan은 게스트에 필요하지
않습니다. Jterm은 [전용 콘솔](session.md)에 자식을 연결합니다.

QEMU에서 프레임버퍼 한 개, PS/2 마우스, PS/2 또는 USB 키보드와 COM1을
확인했습니다. USB 마우스는 지원하지 않습니다. 실제 하드웨어에서는 데스크톱을
테스트하지 않았습니다. 프레임버퍼가 없으면 JWC가 프롬프트로 돌아옵니다. 응답하지 않는
그래픽 앱을 연결된 키보드에서 **Ctrl+Alt+Esc**로 중단할 수 있습니다.
저장하지 않은 작업이 사라지므로 마지막 수단으로 쓰세요.
