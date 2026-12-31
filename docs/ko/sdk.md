# Jihoop에서 Jihoox 호출하기

[English](../sdk.md) · [작업 공간](workspace.md) · [데스크톱](desktop.md) · [SDK 소스](../../src/sdk/)

`jihoox>`에서 한 줄씩 실행해 보세요. 프롬프트가 필요할 때 `import jihoox`를
추가합니다. `jihoox.` 뒤에서 **Tab**을 누르면 쓸 수 있는 이름이 보입니다.
`:help api`로 짧은 예제를 볼 수 있습니다.

```jihoop
jihoox.fetch()
jihoox.info().online
jihoox.inspect("/hello").entry
jihoox.launch("/hello", ["Ada Lovelace"])
jihoox.run("/examples/system.jhp")
```

네 번째 식은 공백이 든 이름을 인자 하나로 전달합니다. 인사 프로그램은
이름을 출력하고 `42`를 돌려줍니다. 마지막 프로그램은 시스템 정보를 읽고
자신에게 프롬프트 제어 권한이 없는지 확인합니다.

## 앱 만들기

파일에서는 SDK를 직접 가져오세요. [시스템 정보 예제](../../root/examples/system.jhp)도
프레임버퍼 없이 실행할 수 있습니다.

```jihoop
import jihoox

fn main() -> i64 {
    var machine = jihoox.info()
    if machine.error != 0 { return 1 }
    println("Jihoox", jihoox.text(&machine.version))
    println("Online CPUs", machine.online)
    println("Display", machine.width, machine.height)
    0
}
```

`out/` 밖에 `demo.jhp`로 저장하고 Jihoox 저장소에서 빌드하세요.

```sh
jihoop build sdk --offline
JIHOOP_LIB="$PWD/out/sdk/lib" jihoop build --target jihoox --offline \
    --static-safety --services console demo.jhp -o out/demo
```

부팅 볼륨을 만들기 전에 `out/demo`를 `root/bin/demo`로 복사합니다. 부팅 후
`jihoox.run("/bin/demo")`를 실행하세요. 게스트에서 소스도 편집하고 빌드하려면
`demo.jhp`를 `root/examples/`에 넣고 `jihoox.run("/examples/demo.jhp")`를
실행합니다. 라이브러리 경로 설정은 [호스트 빌드](boot.md), 자식 프로세스의
권한 상속은 [JX64](jx.md) 문서에서 다룹니다.

## 모듈 고르기

| 가져올 모듈 | 용도 | 필요한 권한 |
| --- | --- | --- |
| `jihoox` | `info()`로 시스템 정보 읽기, `fetch()`로 출력, `fetch_plain()`으로 로고와 색상 없이 출력 | `console`, 가동 시간은 `clock` |
| `jihoox` | `inspect(path)`로 실행 파일 정보 읽기, `services()`로 현재 권한 확인 | 파일 검사에는 `files` |
| `jihoox` | `locate(path, query)`로 [디버그 빌드의 소스 위치](jx.md#소스-위치-찾기) 찾기 | `files` |
| `jihoox.file` | 파일 읽기와 [변경을 확인한 뒤 저장하기](files.md) | `files` |
| `jihoox.screen` | 전경 프로그램에서 [텍스트 화면](framebuffer.md)에 줄을 그리고 직렬 출력을 모아서 전송 | `console` |
| `jihoox.graphics` | 전경 [화면](graphics.md)을 열고 픽셀 그리기, 키와 포인터 입력 받기 | `console`, 양수 제한 시간에는 `clock` |
| `jihoox.window` | [창 만들기](window.md) · 같은 앱에서 직접 화면을 열거나 부모가 배치한 창 안에 그리기 | 두 경로 지원 시 `console,clock,tasks` |
| `jihoox.link` | 직계 자식과 크기가 제한된 [메시지](link.md) 주고받기 | 양쪽 모두 `tasks`, 제한 시간 지정 시 `clock` |
| `jihoox.session` | 자식 프로그램에 별도 크기와 입출력을 가진 [전용 콘솔](session.md) 제공 | `console,files,tasks`와 자식에게 필요한 권한 |
| `jihoox.dubeol` | 두벌식 키 입력을 한글로 조합 | 시스템 호출 없음 |

시스템 정보는 먼저 `info.error`를 확인하세요. `console` 권한이 없으면
`-13`을 돌려줍니다. `clock` 권한이 없을 때 가동 시간은 `-1`이고, 그래픽
화면이 없으면 너비와 높이는 0입니다. `jihoox.text`가 가리키는 문자열은
`Info` 안에 있으므로 그 값이 살아 있는 동안만 사용하세요. `cards`의 앞
`count`개 항목만 유효합니다. 펌웨어 포인터, 장치 일련번호, 화면 메모리
주소는 제공하지 않습니다.

## 주소를 소스 위치로 바꾸기

```jihoop
jihoox.debug("/examples/welcome.jihoop", "/app")
jihoox.locate("/app", "main").line
```

이 예제는 `5`를 반환합니다. 두 번째 인자에 `RIP`의 16진수 주소도 넣을 수
있습니다. 앱에서 `var site = jihoox.locate(path, query)`로 받아 `site.error`가
0인지 먼저 확인하세요. `site.line`과 `site.column`은 1부터 세며 소스 위치를
모르면 0입니다. 열은 UTF-8 바이트 단위입니다. `jihoox.source_path(&site)`와
`jihoox.symbol_name(&site)`은 반환값에 들어 있는 이름을 가리킵니다. 각 이름은
최대 512바이트입니다. 디버그 정보가 없으면 `-61`, 일치하는 함수나 주소가
없으면 `-2`를 돌려줍니다. 파일의 원시 문자열을 표시할 때 제어 문자를 거르세요.

## 작업 공간 제어하기

아래 호출은 전경 [작업 공간](workspace.md)에서 사용합니다. 각 이름 앞에
`jihoox.`를 붙이세요. `:fetch`와 `:gui` 같은 짧은 별칭도 쓸 수 있습니다.
선언 관리, `:type`, `:help`는 셸이 처리하며 복구 프롬프트에는 최소한의
명령만 있습니다.

| 할 일 | 호출 |
| --- | --- |
| 시스템 정보 확인 | `system()`, `log()`, `version()`, `disk()`, `network()`, `gpu()` |
| 장치 제어 | `link_up()`, `gpu_probe()`, `gpu_scroll(enabled)`, `gpu_test()`, `gpu_sdma()` |
| 파일 탐색과 검색 | `list(dir)`, `cat(path)`, `stat(path)`, `describe(path)`, `find(dir, name)`, `grep(dir, text)`, `more()`, `open_result(number)` |
| 파일 편집 | `edit(path)`, `mkdir(dir)`, `copy(src, dst)`, `move(src, dst)`, `remove(path)` |
| 프로젝트 작업 | `check(path)`, `build(path)`, `test(path)`, `debug(src, dst)`, `prove(src, dst)`, `checked()`, `checked_ko()` |
| 프로그램 실행 | `run(path)`, `launch(path, args)`, `background(path, args)` |
| 작업 관리 | `jobs()`, `output(pid)`, `wait(pid)`, `foreground(pid)`, `cancel(pid)`, `rebuild()` |
| 부팅 이미지 검사 | `hello()`, `files()`, `kernel_check()` |
| [데스크톱](desktop.md) 열기 | `has_desktop()`, `gui()`, `gui_ko()`, `jem(path)`, `jem_ko(path)`, `jterm()`, `jterm_ko()`, `jsh()`, `jsh_ko()` |
| 저장과 종료 | `sync()`, `shutdown()` |

`run`과 `launch`는 실행이 끝날 때까지 기다린 뒤 종료 코드나 음수 오류를
돌려줍니다. `background`는 PID나 음수 오류를 돌려줍니다. 작업 핸들을
쓰려면 `kernel.run`이나 `kernel.rebuild`를 사용하세요. `sync()`는 연결된
볼륨과 `/work`의 내용이 같은지 돌려줍니다. 시스템 종료는 현재 식이
성공하고 프롬프트에서 직접 확인한 뒤에만 진행합니다.

[Init](../../src/kernel/workspace.jhp)은 [연산 번호](../../src/sdk/control_abi.jhp)를 받고
호출자의 메모리에 접근할 수 있을 때 길이가 명시된 인자를 복사합니다. 부팅
셸과 이 셸의 현재 단일 스레드 전경 평가기만 작업 공간 제어를 요청할 수
있습니다. 여기서 시작한 앱, 다른 셸, 창 안에서 실행한 프로그램, 백그라운드
작업은 다섯 권한이 모두 있어도 제어 호출에서 `-13`을 받습니다. 앱에서
자식을 직접 실행할 때는 `std.process`나 `jihoox.session`을 사용하세요.
