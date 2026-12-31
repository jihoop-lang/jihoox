# Jihoox에서 프로그램 인수 받기

[English](../launch.md) · [JX64](jx.md) · [작업 공간](workspace.md)

`fn main(args: []str)`으로 프로그램 인수를 받을 수 있습니다. `args[0]`은
프로그램 이름 뒤에 오는 첫 번째 인수입니다. 공백이 든 문자열도 인수
하나로 전달되고 빈 문자열의 길이는 0입니다.

```jihoop
fn main(args: []str) {
    for i, word in args {
        println(i, word.len, word)
    }
}
```

Jihoox 프롬프트에서 [예제](../../root/examples/arguments.jhp)에 직접 인수 세 개를
넘겨 보세요. 한 줄씩 입력하고 Enter를 누르세요.

```jihoop
jihoox.launch("/examples/arguments.jhp", ["two words", "", "42"])
```

[작업 공간 API](sdk.md)는 프로그램 실행이 끝날 때까지 기다리고 종료
코드를 돌려줍니다. 백그라운드 작업 핸들을 쓰려면 다음과 같이 실행하세요.

```jihoop
let demo = kernel.launch("/examples/arguments.jhp", ["two words", "", "42"])
demo.wait().code
```

마지막 줄은 프로그램의 메시지를 출력하고 `0`을 반환합니다. 인수 없이
실행하려면 `kernel.run("/examples/arguments.jhp").wait()`를 쓰세요.

다른 프로그램에서 세 인수를 넘기려면 아래 코드를 `caller.jhp`로 저장하고
`jihoox.run("caller.jhp")`를 입력하세요. `--` 뒤에는 실행할 프로그램의 인수를 씁니다.

```jihoop
import std.arena { release }
import std.task as task

fn main(argc: i64, argv: **u8) {
    let ctx = task.context(argc, argv)
    defer release(ctx.mem)
    task.run(ctx, ["jihoop", "run", "--offline", "/examples/arguments.jhp",
            "--", "two words", "", "42"])
}
```

예제는 `Three Jihoox arguments, including an empty one`을 출력합니다.
각 인수의 바이트 길이는 9, 0, 2입니다. 호출하는 쪽은 `task.context`를
만들기 위해 `argc, argv` 형식을 사용합니다. 이 형식에서는 `argc`에
프로그램 이름까지 포함하고 `argv[0]`에 그 이름을 둡니다. `argv[argc]`의
널 포인터 뒤에는 환경 변수 문자열의 포인터 목록이 이어지고 마지막에
널 포인터가 한 번 더 옵니다.

## 시작 레코드 전체 읽기

프로그램 이름, 환경 변수, 허용된 서비스를 확인하려면 직접 진입점을
정의하세요. 컴파일러가 초기 스택 포인터를 `_start`에 전달합니다.
이 함수는 돌아갈 호출자가 없으므로 `exit`로 직접 종료해야 합니다.

```jihoop
import libjihoop.jihoox { Launch, LAUNCH_MAGIC, LAUNCH_VERSION }
import std.io { exit }

fn _start(p: *Launch) {
    if p.magic != LAUNCH_MAGIC || p.version != LAUNCH_VERSION { exit(126) }
    println(p.program, p.args.len, p.environment.len, p.services)
    exit(0)
}
```

첫 페이지의 배치는 [JX64 시작 레코드](jx.md#시작-레코드-읽기)에 설명되어
있습니다. 프로그램 이름 뒤에 인수를 최대 63개, 환경 변수 문자열을 최대
64개까지 넣을 수 있습니다. 레코드와 서술자, 문자열, 문자열마다 붙는
종료 바이트를 모두 합쳐 4096바이트 안에 들어가야 합니다.

## 프로그램 시작 또는 교체

런타임에서 사용하는 두 요청은 `libjihoop.jihoox` 모듈에 정의되어 있습니다.

| 호출 | 입력 | 결과 |
| --- | --- | --- |
| `NR_SPAWN` | `*Start` | 자식 프로세스 ID 또는 음수 오류 코드 |
| `NR_REPLACE` | 열어 둔 실행 파일의 디스크립터와 `*Arguments` | 현재 프로세스에서 새 프로그램을 시작하거나 음수 오류 코드 반환 |

`Arguments`에는 `program: str`, `args: []str`, `environment: []str`가
들어갑니다. `Start.words`가 이 값을 담습니다. 실행 파일의 경로
`Start.path`는 `words.program`과 달라도 됩니다. 상대 경로는 자식의 작업
디렉터리에서 찾습니다. `cwd`가 비어 있으면 부모의 작업 디렉터리를
물려받습니다. `streams`는 표준 입력, 출력, 오류 순으로 디스크립터 세 개를
담습니다. `group`을 켜면 새 프로세스 그룹을 만듭니다.

호출이 끝날 때까지 요청과 요청이 참조하는 데이터를 유지해야 합니다.
[커널](../../src/process/request.jhp)은 메모리 범위를 검사하고 길이에 맞춰
문자열을 복사한 뒤 자식 프로세스를 등록하거나 기존 프로그램을 교체합니다.
문자열 안에는 값이 0인 바이트를 넣을 수 없습니다. 두 호출 모두 `files`와
`tasks` 서비스가 필요합니다. 새 프로그램은 호출자가 가진 서비스 안에서만
권한을 요청할 수 있습니다.
