# Jihoox에서 작업하기

[English](../workspace.md) · [빌드](../../README.ko.md) · [USB](usb.md) · [커널](kernel.md) · [파일](files.md) · [편집기](editor.md) · [프레임버퍼](framebuffer.md)

`jihoox>`에서 Jihoop 코드를 한 줄씩 입력하고 Enter를 누릅니다.
[Jihoox API](sdk.md)를 바로 호출할 수 있습니다. `jihoox.fetch()`는 시스템
정보를 표시하고 `jihoox.info().online`은 CPU 개수를 돌려줍니다. 선택
[데스크톱](desktop.md)을 설치했다면 `jihoox.gui_ko()`로 JWC를 여세요.
`:help api`에 자주 쓰는 호출이 있습니다.

```text
jihoox> :type jihoox.inspect("/hello")
Program
jihoox> jihoox.inspect("/hello").format
JX64
jihoox> jihoox.inspect("/hello").entry
main(args: []str)
```

부팅 아카이브에 담긴 `/hello`를 실행 전에 살펴보세요.
`jihoox.inspect("/hello").services`는 이 프로그램이 요청한 서비스를,
`jihoox.services()`는 현재 쓸 수 있는 서비스를 보여 줍니다.
`:type`을 쓰면 컴파일러가 식을 실행하지 않고 타입을 알려 줍니다.

프롬프트가 필요에 따라 `import jihoox`와 `import libjihoop.kernel`을
자동으로 추가합니다. 같은 이름을 직접 선언하면 그 선언을 우선합니다. 프로그램 파일에서는
[services.jhp](../../root/examples/services.jhp)처럼 import를 직접 적으세요.
프로그램 정보를 읽으려면 `files` 서비스가 필요합니다. 결과를 `info`에
담았다면 다른 필드를 읽기 전에 `info.error == 0`인지 확인하세요.

## 선언 보관하기

```text
jihoox> let x = 6
Defined.
jihoox> x * 7
42
jihoox> fn twice(n) = n + n
Defined.
jihoox> twice(x)
12
jihoox> :type x
i64
```

단독으로 쓴 `let`은 보통 상수로 저장됩니다.
아래에서 다루는 [작업 이름](#백그라운드에서-작업-실행하기)은 작업 목록에
남습니다. 검사에 통과한 함수, import 등도 같은
세션에서 계속 쓸 수 있습니다. 식은 입력할 때마다 새 프로세스에서 실행합니다.
값을 바꾸며 계산하려면 `{ var n = 1; n += 1; n }`처럼 한 블록에 넣으세요.
입력한 코드에 오류가 있어도 기존 선언은 남습니다. 위쪽 방향키로 불러와 고쳐 보세요.

## 선언 증명하기

`jihoox.checked_ko()`나 `jihoox.checked()`로 Jihoop 세션을 따로 시작하세요. 게스트
컴파일러의 증명 프롬프트가 실행되는 동안 작업 공간의 입력은 잠시 멈춥니다.
`:quit`으로 돌아오면 기존 선언과 작업을 그대로 사용할 수 있습니다.

```text
jihoox> let score = 21
jihoox> jihoox.checked_ko()
jihoop> def score : u64 = 6u64 * 7u64
jihoop> score
42u64
jihoop> pub def proof : Path(u64, score, 42u64) by refl
jihoop> :save score.jihoop
jihoop> :quit
jihoox> score
21
jihoox> jihoox.check("score.jihoop")
```

`jihoox.edit("score.jihoop")`을 열어 식을 바꿔 보세요. **Ctrl+K**를 누르면 새
값에 대해 증명이 성립하는지 검사합니다. 나중에 증명을 이어 가려면
`jihoox.checked_ko()`를 실행한 뒤 `:load score.jihoop`을 입력하세요.

## 증명 다시 검사하기

예제의 실행 권한 정책을 다루는 정리 두 개를 검사해 보세요.

```text
jihoox> jihoox.prove("/examples/jxinfo/tests/main.jihoop", "/grant")
checked cubical theorems: 2
matched expected cubical goals
jihoox> jihoox.launch("/bin/jproof", ["/grant.jcube", "/grant.jgoals"])
```

`jihoox.prove`는 증명과 목표를 각각 새 파일에 쓴 뒤 콘솔과 파일 권한을 가진 독립
검사기로 확인합니다. 예제 프로그램 자체는 실행하지 않습니다.
`jihoox.launch("/bin/jproof", ["/grant.jcube", "--show"])`로 명제를 읽어 볼 수도 있습니다.

두 파일은 같은 소스에서 생성합니다. 특정 명제를 계속 확인하려면 목표를
먼저 검토하고 신뢰하는 사본을 남겨 두세요. 새 증명을 그 사본에 대조하면
명제가 달라졌을 때 검사에 실패합니다. 매번 새 이름을 쓰세요.
도중에 실패하면 먼저 생성한 파일이 남아 있을 수 있습니다.

## 코드 자동 완성

처음 프롬프트를 열고 `p`를 입력한 뒤 **Tab**을 누르면 `print`가 완성됩니다.
`path`처럼 `p`로 시작하는 다른 이름도 정의했다면 Tab을 눌러 후보를 확인하세요.
`kernel.` 다음에 **Tab**을 누르면 모듈에서 공개한 이름이 보입니다.
`kernel.inspect("/he`나 `kernel.run("/exa`처럼 따옴표 안에 경로를 쓰다가
Tab을 누르면 경로도 완성할 수 있습니다. `jihoox.jem_ko("/exa`에서도
마찬가지입니다. `jihoox.copy("/hello", "/tm`을 쓰고 **Tab**을 누르면
두 번째 경로가 `/tmp/`까지 완성됩니다. 새 파일 이름을 이어 쓰세요.

`twice`를 정의한 상태에서 `twi`를 쓰고 **Tab**을 누르면 `twice`가 완성됩니다.
`(`를 붙이고 **Tab**을 한 번 더 누르면 `twice(n)`이 보입니다. 이어서 `21)`을
쓰고 Enter를 누르면 결과는 `42`입니다. `import std.ti` 뒤에서 Tab을 누르면
`time`이 완성됩니다. 이어서 ` as clock`을 입력하고 다음 줄에 `clock.`을 쓴 뒤
**Tab**을 눌러 모듈에 어떤 이름이 있는지 살펴보세요.

Tab은 키워드, 내장 함수, 저장된 선언과 작성 중인 블록에서 이름을 찾습니다.
여러 줄로 입력 중인 코드도 살펴봅니다. `var p = zeroed(Point)`처럼 타입이
드러나는 경우에는 필드도 제안합니다. 다른 모듈이 다시 공개한 이름도
최대 6단계, 모듈 16개까지 따라갑니다. 후보를 찾는 동안에는 코드를 실행하지
않습니다. 컴파일러 검사는 코드를 제출할 때 받습니다.

## 프로그램 편집하기

`jihoox.edit("/examples/greet.jhp")`로 파일을 열고 따옴표 안의 인사말을 고친 다음
**Ctrl+R**로 저장하고 실행하세요. 이름을 묻는 줄에 답을 입력합니다.
화면에서는 소스 아래에 결과가 표시되고 커서는 편집기에 남습니다.
COM1에서는 다음 편집 입력이 들어오면 ANSI 편집기로 돌아갑니다.
**Esc**를 누르면 전체 실행 기록으로 돌아갑니다. 저장하지 않은 변경이
있으면 버리기 전에 확인합니다.

`read_line_into(` 바로 뒤에 커서를 놓고 **Tab**을 누르면 매개변수와 반환
타입을 볼 수 있습니다. 프레임버퍼와 COM1은 커서를 공유하며 각 화면 크기에
맞춰 독립적으로 스크롤합니다.

![read_line_into의 매개변수 안내와 greet.jhp 실행 결과](../editor.png)

새 파일은 `jihoox.edit("main.jhp")`로 열어 보세요. 아래 프로그램을 입력할 때 Enter를
누르면 들여쓰기가 이어지고, 빈 줄에서 닫는 중괄호를 입력하면 한 단계 줄어듭니다.

```jihoop
fn main() {
    println(6 * 7)
}
```

`printl` 뒤에 **Tab**을 눌러 `println`을 완성해 보세요. 편집기는 열어 둔 파일과
이 파일이 가져온 모듈에서 이름을 찾습니다. 후보가 많으면 Tab을 다시 눌러
다음 목록을 볼 수 있습니다. 빈 줄에서는 Tab으로 들여씁니다. **Ctrl+Z** 한 번으로
자동 완성을 되돌립니다. **Ctrl+S**로 저장하고 **Ctrl+R**로 실행합니다.
**Ctrl+K**로 저장하고 검사합니다. 컴파일러가 수정을 제안하면 **Ctrl+T**로
미리 보고 **Y**로 적용합니다. `Ctrl+T note`가 보이면 **Ctrl+T**로 내용을
바꾸지 않고 오류와 [관련 위치](editor.md#효과를-검사하는-jihoop-프로그램-편집하기)
사이를 오갈 수 있습니다.
최대 64 KiB의 출력 가능한 ASCII, 한글, 탭, LF 줄바꿈을 지원하며 직전 편집
256개까지 취소할 수 있습니다. 실행한 프로그램이 파일을 바꾸면 편집기는
그 버전을 덮어쓰지 않습니다. 새 파일을 열려면 상위 디렉터리가 있어야 합니다.

[NVMe](nvme.md)와 [studio](studio.md) 모드에서 `jihoox.sync()`로 `/work`를 저장하면 재부팅 후에도
유지됩니다. 다른 파일과 선언은 RAM에만 있습니다.
부팅할 때마다 쓸 프로그램은 호스트 저장소의 `root/main.jhp`에 넣고
[부팅 볼륨을 다시 빌드하세요](../../README.ko.md#워크스페이스에서-부팅하기).

## 여러 파일에서 찾기

`:find greet.jhp`로 경로의 일부가 일치하는 파일을 찾으세요.
`:grep /examples -> match read_line_into`는 해당 디렉터리 아래에서 지정한
문자열을 찾습니다. 일치하는 줄마다 첫 번째 결과의 경로, 줄 번호, 바이트
기준 열 번호를 표시합니다. `:open 1`로 [편집기](editor.md)에서 첫 번째
결과를 여세요. **Ctrl+F**로 찾아 바꾸거나 **Ctrl+G**로 다른 줄에 갈 수 있습니다.

두 명령 모두 대소문자를 구분합니다. 디렉터리와 화살표를 생략하면 루트부터
검색합니다. 프롬프트에서 열 수 있는 512바이트 이하의 경로 중 출력 가능한
이름만 검색합니다. `:grep`은 편집기가 지원하는 64KiB 이하의 텍스트 파일을
검색합니다. `:more`는 현재 파일 트리에서 앞 페이지를 건너뛰고 다음 페이지를
보여 줍니다. 결과 번호는 페이지마다 새로 매깁니다. 프로그램이 파일을 이동하거나
교체했다면 다시 검색하세요.

## 프로젝트 파일 정리하기

예제 파일을 복사해 새 이름으로 실행해 보세요. **Tab**으로 경로를 완성할 수 있습니다. 디렉터리로 복사할 때는 대상 경로에 새 파일 이름까지
적으세요.

```jihoop
jihoox.mkdir("my project")
jihoox.copy("/examples/hello.jhp", "my project/main.jhp")
jihoox.move("my project", "demo")
jihoox.stat("demo/main.jhp")
jihoox.run("demo/main.jhp")
```

두 경로는 별도의 문자열입니다. 이름 안의 공백은 그대로 유지됩니다.
복사와 이동 모두 기존 파일을 덮어쓰지 않습니다. 복사본에는 실행 권한이 유지됩니다.
정리하려면 `jihoox.remove("demo/main.jhp")`와 `jihoox.remove("demo")`를 차례로 입력하고 각각
`y`와 Enter로 확인하세요. Enter만 누르면 취소합니다. 하위 파일이 있는
디렉터리는 지울 수 없습니다.

## 테스트, 빌드와 인수 전달

프로젝트를 새 이름으로 복사해 보세요. 파일과 빈 디렉터리를 모두 RAM에
복사한 뒤에만 대상 경로가 나타납니다. 작업 디스크를 쓴다면 아래 `demo`를
`/work/demo`로 바꾸고 `jihoox.sync()`를 실행하면 다음 부팅에도 사용할 수 있습니다.

```jihoop
jihoox.copy("/examples/project", "demo")
jihoox.check("demo/main.jhp")
jihoox.test("demo")
jihoox.build("demo")
jihoox.run("demo/out/bin/answer")
```

테스트에 성공하면 `PASS  cleanup/tree`가 나오며 프로그램은
`The answer is 42`를 출력합니다. 프로젝트 진입점은 `jihoox.check("demo")`로
검사하세요. 세 컴파일러 명령은 모두 오프라인으로 실행되며 완료까지 기다립니다.

[jxinfo 프로젝트](../../root/examples/jxinfo)는 두 이미지를 실행하지 않고
서비스 마스크를 비교합니다. 프로젝트 선언에서 실행 파일을 직접 빌드하며
[테스트](../../root/examples/jxinfo/tests/main.jihoop)는 서비스 상속의
추이성과 스레드 권한이 없는 작업이 새로 스레드를 요청하는 이미지를
실행할 수 없음을 증명합니다.

```jihoop
jihoox.test("/examples/jxinfo")
jihoox.build("/examples/jxinfo")
jihoox.run("/examples/jxinfo/out/jxinfo")
jihoox.launch("/examples/jxinfo/out/jxinfo", ["/bin/jihoop", "/hello"])
```

기본 비교 결과는 `JX64 3 -> 31 denied`입니다. 이미지 순서를 바꾸면
`JX64 31 -> 3 allowed`가 나옵니다. `std.checked.jihoox.canLaunch`는
자식의 요청이 부분집합인지, 부모에게 파일과 작업 권한이 모두 있는지
검사합니다. 예를 들어 부모와 자식이 모두 3이면 부모에게 작업 권한이
없으므로 실행할 수 없습니다. 실제로 실행할 때는 Jihoox가 파일과
사용 가능한 자원도 확인합니다.

```jihoop
jihoox.launch("/hello", ["Ada Lovelace"])
jihoox.launch("/examples/arguments.jhp", ["two words", "", "42"])
```

배열의 항목 하나가 인수 하나입니다. 빈 문자열도 그대로 전달됩니다.
`:run`과 `:bg` 별칭을 쓸 때는 프로그램과 인수 사이에 ` -- `를 넣습니다. 입력 전체와
일치하는 파일 이름이 있으면 그 파일을 우선합니다. 인수에만 큰따옴표와 역슬래시
이스케이프를 사용합니다. 빈 큰따옴표 한 쌍은 빈 인수 하나이며 역슬래시 다음
바이트는 그대로 전달됩니다. 셸 확장은 없습니다. 프롬프트의 512바이트 한도 안에서
빈 문자열을 포함해 실행 파일은 최대 63개, 소스 프로그램은 최대 59개의 인수를 받습니다.

## 백그라운드에서 작업 실행하기

커널을 다시 빌드하는 동안에도 같은 프롬프트에서 다른 코드를 실행할 수 있습니다.

```text
jihoox> :type kernel.rebuild()
Job
jihoox> let build = kernel.rebuild()
Bound build.
jihoox> :type build.status()
JobState
```

`build.` 뒤에서 **Tab**을 눌러 어떤 호출을 할 수 있는지 살펴보세요.
`build.status()`로 진행 상태를, `build.output()`으로 지금까지의 출력을
확인합니다. `build.wait()`를 호출하면 작업이 끝날 때까지 기다린 뒤
`JobExit` 타입의 결과를 받습니다.
`code`는 종료 코드, `signal`은 종료 신호입니다. 빌드한 커널이 원본과
일치하면 `compared`에 비교한 바이트 수가 들어갑니다. 결과를 받기 전에는
`{ let state = build.status(); state == kernel.Done }`처럼 블록 안에서도
작업 상태를 쓸 수 있습니다.

입력을 받는 프로그램도 실행해 보세요.
`let demo = kernel.run("/examples/greet.jhp")`를 입력하고 상태가
`Input`이면 `demo.foreground()`를 실행한 뒤 이름을 입력하세요.
백그라운드 작업은 키보드를 쓸 차례를 기다립니다. 이때 `demo.wait()`를
호출하면 `code`가 `-11`인 결과를 받고 작업은 그대로 남습니다. 작업을
멈추고 결과를 받으려면 `demo.cancel()`을 쓰세요. 어떤 호출을 쓰든
종료한 작업의 결과를 받으면 이름을 다시 쓸 수 있습니다.
이후 `kernel.named("demo").status()`의 결과는 `Missing`입니다.

[예제 프로젝트](../../root/examples/project)를 테스트하고 빌드해 보세요.
한 줄씩 실행하면 테스트와 빌드는 각각 `0`을 반환하고 프로그램 형식은
`JX64`로 나옵니다. 마지막 줄을 실행하면 `The answer is 42`가 출력되고
종료 코드 `0`이 보입니다.

```jihoop
let checks = kernel.test("/examples/project")
checks.wait().code
let app = kernel.build("/examples/project")
app.wait().code
kernel.inspect("/examples/project/out/bin/answer").format
kernel.run("/examples/project/out/bin/answer").wait().code
```

`kernel.test`와 `kernel.build`는 프로젝트 디렉터리에서 게스트 컴파일러를
오프라인으로 실행합니다. 인수를 넘길 때는
`kernel.launch("/hello", ["Ada"]).wait().code`를 입력해 보세요.
Ada에게 인사하고 종료 코드 `42`를 반환합니다. 빈 문자열이나 공백이 든
이름도 그대로 인수 한 개로 전달합니다.

단독 `let`으로 이름을 붙이면 작업을 한 번만 시작합니다.
이름은 아직 쓰지 않은 64바이트 이하의
ASCII 식별자로 정하세요. 프롬프트는 식을 실행할 때마다 새 프로세스에서
이름으로 작업을 다시 찾습니다. `:show`와 `:save`에는 직접 쓴 선언만
들어갑니다. `:undo`와 `:reset`을 실행해도 작업은 계속됩니다.
이 작업 목록은 프롬프트에서 실행하는 식으로 관리합니다.
별도 프로그램에서는 `std.process`로 자식 프로세스를 관리할 수 있습니다.

`kernel.jobs()`로 이름과 상태를 볼 수 있습니다. `build`만 입력하거나 이름을 붙이지
않고 작업을 시작해도 목록이 보입니다. 이름이 없는 작업에는 화면에 나온
`kernel.job(…)` 식을 쓰세요. 예를 들어 `kernel.job(23)`이 보이면
`let work = kernel.job(23)`으로 이름을 붙일 수 있습니다. 아래 명령을 쓰면
같은 작업을 프로세스 번호(PID)로 관리할 수 있습니다.

`jihoox.wait(`처럼 왼쪽 괄호까지 쓰고 **Tab**을 누르면 현재 작업 번호를
완성합니다. 여러 번호가 일치하면 공통 부분을 채웁니다. 다시 **Tab**을 누르면
후보가 보입니다. `kernel.job(`이나 아래의 PID를 받는 다른 호출에서도
동작합니다. 별칭을 쓰면 명령 뒤에 공백을 넣고 **Tab**을 누르세요.

`jihoox.wait`로 기다리는 동안 **Ctrl+C**를 누르면 작업을 계속 실행한 채
프롬프트로 돌아옵니다. 일반 줄 입력을 쓰는 전경 프로그램에서는 **Ctrl+C**로
프로그램을 종료합니다. 원시 입력 모드에서는 바이트 값 3을 받습니다.

| Jihoop 식 | 별칭 | 동작 |
| --- | --- | --- |
| `jihoox.background("/hello", ["Ada"])` | `:bg /hello -- Ada` | 프로그램을 시작하고 PID를 돌려줍니다. |
| `jihoox.rebuild()` | `:bg :kernel` | 다른 작업을 하는 동안 커널을 다시 빌드해 원본과 비교합니다. |
| `jihoox.jobs()` | `:jobs` | 작업별 PID, 상태, 마지막으로 실행한 CPU, 프로그램을 표시합니다. |
| `jihoox.output(pid)` | `:output PID` | 작업을 목록에 남겨 두고 그동안 모은 출력을 봅니다. |
| `jihoox.foreground(pid)` | `:fg PID` | 그동안 모은 출력을 표시하고 종료할 때까지 콘솔을 작업에 넘깁니다. |
| `jihoox.wait(pid)` | `:wait PID` | 종료를 기다려 출력과 종료 상태를 확인하고 목록에서 지웁니다. 입력을 기다리면 `jihoox.foreground(pid)`를 쓰세요. |
| `jihoox.cancel(pid)` | `:kill PID` | 작업을 중단하고 종료 상태를 확인합니다. |

목록에는 작업 8개까지 두고 백그라운드 출력은 작업별로 최대 16 KiB까지
보관합니다. 종료한 작업도 이름이나 PID로 결과를 받을 때까지 자리를
차지합니다. `jihoox.system()`으로 사용 중인 CPU 수와 각 CPU의 작업 전환 횟수를 볼 수 있습니다.

## 시스템 정보 보기

`jihoox>`에서 `jihoox.fetch()`를 입력하면 실행 중인 버전, 부팅 후 경과 시간,
하드웨어와 저장소 정보가 표시됩니다. `jihoox.fetch_plain()`은 로고와 색을 빼고
같은 내용을 보여 줍니다. 두 명령 모두 COM1에서 쓸 수 있습니다.
화면이 72열보다 좁으면 로고가 사라지고 긴 값은 다음 줄로 이어집니다.

![QEMU VGA와 1280 × 800 화면, 온라인 CPU 두 개를 표시하는 Jihoox](../fetch.png)

- **CPU**는 현재 온라인인 논리 CPU 수입니다. [SMBIOS](boot.md#펌웨어가-넘기는-정보)에서
  읽을 수 있으면 CPU 모델명과 컴퓨터 또는 메인보드 이름도 표시합니다.
- **GPU**는 Jihoox가 인식한 PCI 그래픽 장치 목록입니다. **Console**은
  스크롤과 화면 채우기에 사용하는 드라이버입니다.
  [`jihoox.gpu_scroll(true)`](gpu.md#콘솔-가속-사용하기) 전후에 `jihoox.fetch()`를 실행해 비교해 보세요.
- **Memory**는 [커널이 관리하는 메모리](memory.md)의 사용량과 전체 크기를
  MiB 단위로 표시합니다. **Installed**는 펌웨어에서 시스템 메모리 슬롯을 모두
  확인한 경우에만 표시하는 설치 용량입니다.
- **Storage**에서 작업용 디스크가 연결됐는지 확인하세요. `/work`의 변경 사항을
  저장하려면 `jihoox.sync()`를 실행합니다. RAM만 쓸 때는 종료하면 변경 사항이 사라집니다.

## 명령

아래 표는 세션 제어와 짧은 별칭을 정리합니다. 시스템 작업에는 [같은
기능의 Jihoox 함수](sdk.md)를 사용할 수 있습니다. `:gui`는 `jihoox.gui()`,
`:jem 파일`은 `jihoox.jem("파일")`을 호출합니다.

| 입력 | 동작 |
| --- | --- |
| `:help [주제]` | 명령 요약을 표시합니다. `api`, `code`, `editor`, `files`, `jobs`, `projects`를 선택할 수 있습니다. |
| `:checked [en 또는 ko]` | Jihoop 증명 세션을 엽니다. `:quit`으로 돌아옵니다. |
| `:type 식` | 실행 없이 식의 타입을 확인합니다. |
| `:show` | 현재 저장된 선언을 출력합니다. |
| `:undo` | 마지막에 추가한 선언이나 묶음을 제거합니다. |
| `:reset` | 선언을 비웁니다. RAM 파일은 남습니다. |
| `:begin`, `:end`, `:cancel` | 여러 줄 입력을 시작하거나 제출하거나 버립니다. |
| `:save 경로` | 선언을 새 RAM 파일에 저장합니다. 기존 파일은 덮어쓰지 않습니다. |
| `:load 경로` | 파일의 선언을 검사해 추가합니다. `main`이 있는 프로그램은 `:run`으로 실행하세요. |
| `:ls [디렉터리]`, `:cat 경로` | 한 번에 128개씩 나열하거나 64 KiB까지 텍스트 파일을 읽습니다. 경로는 게스트 루트 기준이며 이름 안의 공백을 따옴표로 감싸지 않습니다. |
| `:mkdir 경로`, `:stat 경로` | 디렉터리 하나를 만들거나 종류, 크기, 아이노드, 권한을 표시합니다. |
| `:cp 원본 -> 대상`, `:mv 원본 -> 대상` | 파일이나 디렉터리를 새 이름으로 복사하거나 이동합니다. |
| `:rm 경로` | 파일 또는 빈 디렉터리를 확인 후 지웁니다. |
| `:find 이름`, `:grep 문자열` | 경로나 내용을 검색합니다. `디렉터리 -> 검색어`로 범위를 좁힙니다. |
| `:open 번호`, `:more` | 검색 결과를 편집하거나 검색·디렉터리 목록의 다음 페이지를 봅니다. |
| `:edit 경로` | 파일을 열거나 만듭니다. 기존 경로에 `:줄:열`을 붙이면 해당 위치로 이동합니다. |
| `:prove 소스.jihoop -> 이름` | `.jcube`와 `.jgoals` 파일을 쓰고 [증명을 다시 검사](#증명-다시-검사하기)합니다. |
| `:debug 소스 -> 프로그램` | `.jhp`나 `.jihoop` 프로그램을 소스 위치와 함께 새 경로에 빌드합니다. |
| `:where 프로그램 [-- 이름이나 주소]` | [함수나 RIP](jx.md#소스-위치-찾기)에 해당하는 편집기 위치를 찾습니다. 기본값은 `main`입니다. |
| `:inspect 경로` | 실행 파일의 형식과 요청한 서비스를 확인합니다. |
| `:check 경로`, `:test 디렉터리`, `:build 디렉터리` | 소스나 프로젝트를 검사하고 테스트 또는 빌드를 실행합니다. |
| `:run [경로] [-- 인수]` | 소스 파일이나 실행 파일을 실행합니다. 생략하면 `/examples/greet.jhp`를 실행합니다. |
| `:fetch`, `:fetch plain` | [시스템 정보](#시스템-정보-보기)를 로고와 함께 보거나 글자만 출력합니다. |
| `:clear`, `:log`, `:system` | 화면을 지우거나 부팅 기록을 다시 보거나 키보드·메모리·ACPI와 [이더넷 링크](kernel.md#이더넷-상태) 상태를 확인합니다. |
| `:link`, `:link up` | RTL8125B의 MAC 주소와 링크 상태를 확인하거나, 링크가 끊겨 있으면 PHY를 깨워 자동 협상을 시작합니다. |
| `:gpu`, `:gpu test` | 그래픽 장치, 콘솔 드라이버와 작업 수를 확인하거나 [GPU 채우기와 복사](gpu.md)를 검증합니다. |
| `:gpu on`, `:gpu off` | [스크롤과 화면 채우기 가속](gpu.md#콘솔-가속-사용하기)을 켜거나 CPU로 돌아갑니다. |
| `:gpu probe` | [실기 RX 9060 XT](gpu.md#rx-9060-xt-직접-제어-실험하기)에 명령을 보내지 않고 화면 설정과 엔진 대기 상태를 확인합니다. |
| `:gpu sdma` | [QEMU에서 RX 9060 XT](gpu.md#qemu에서-rx-9060-xt-사용하기)에 AMD SDMA 명령을 보내고 128픽셀을 검증합니다. |
| `:version`, `:hello`, `:files` | 컴파일러 버전 확인, 인사 예제 빌드, 바이너리 파일 입출력 검사를 실행합니다. |
| `:kernel` | 게스트의 현재 소스로 커널을 다시 빌드해 원본 EFI 이미지와 비교합니다. |
| `:disk`, `:sync` | [NVMe](nvme.md)와 [studio](studio.md) 모드에서 `/work`의 변경 여부를 확인하거나 저장합니다. |
| `:shutdown` | 필요하면 먼저 `:sync`로 `/work`를 저장하세요. `y`와 Enter로 확인하면 [작업을 중단하고 전원을 끕니다](kernel.md#안전한-종료). Enter만 누르거나 Esc를 누르면 취소합니다. |

괄호, 블록 주석, 원시 문자열을 열어 두면 `... `에서 다음 줄을 받습니다.
여러 줄에 걸친 주석과 원시 문자열 안에서 콜론은 글자로 남습니다.
프롬프트에는 최대 256개 묶음, 64 KiB의 선언을 보관합니다.
다른 작업으로 넘어갈 때 `:save math.jhp`, `:reset`을 실행하고 나중에
`:load math.jhp`로 복원할 수 있습니다.

## 키보드

- **위·아래** 방향키로 최근 32줄을 불러오거나 입력 중인 줄로 돌아갑니다.
  **왼쪽·오른쪽**, **Home·End**, **Backspace**, **Delete**로 한 줄에
  출력 가능한 ASCII와 한글을 UTF-8 기준 512바이트까지 편집합니다.
- **Ctrl+O**로 영문과 한글 두벌식을 전환합니다. 두벌식에서 `gksrmf`를 누르면
  `한글`이 입력됩니다. COM1으로 UTF-8 한글을 보낼 수도 있습니다.
  `:help ko`나 `:help 한글`로 한글 사용법을 확인하세요.
- **Tab**은 커서 위치에서 Jihoop 코드를, 입력 끝에서는 명령이나 경로도 완성합니다.
  후보가 여럿이면 공통 부분까지 채우거나 선택지를 표시합니다.
- 예전에 입력한 줄의 일부를 적고 **Ctrl+R**을 누르면 그 내용이 들어간 줄을 찾습니다.
  다시 누르면 더 오래된 기록을 찾습니다. 줄 끝에서 **오른쪽** 방향키나 **Ctrl+F**를
  누르면 이전 기록과 일치하는 나머지 부분을 채웁니다. 프레임버퍼는 구문에 따라
  색을 입히고 제안을 흐리게 표시합니다. COM1 프롬프트에는 실제 입력만 보입니다.
- **Page Up·Page Down**으로 프레임버퍼에 보관한 이전 256줄까지 살펴봅니다.
  **Esc**로 입력에 복귀하고 **Ctrl+L**로 화면을 지웁니다.
- **Ctrl+U**, **Ctrl+K**, **Ctrl+W**는 각각 커서 앞, 커서 뒤, 앞 단어를 지웁니다.
  **Esc**나 **Ctrl+C**는 입력을 취소하거나 실행 중인 프로그램을 중단합니다.
  프로그램 입력이 비었을 때 **Ctrl+D**를 누르면 EOF를 전달합니다.

부팅 검사 결과는 COM1에도 표시됩니다. 키보드와 ACPI 종료 지원 범위는
[USB와 전원 안내](usb.md)를 참고하세요.
