# Jihoox 0.29 복구 개발

이 브랜치는 기존 아카이브의 [51ae20d](https://github.com/jihoop-lang/jihoox/tree/51ae20d9313c5349352f3994cf9a9107111fbd5e)에서 시작합니다.
전원 차단 절차 개선과 .jhp 기반 시스템 프로그램을 보존합니다. 이전 main과
태그의 기록을 덮어쓰지 않습니다.

## 사용하기

같은 디렉터리에 복구용 컴파일러와 Jihoox 체크아웃을 둡니다. 정확한
[컴파일러 복구 커밋](https://github.com/jihoop-lang/jihoop/tree/72ecd0a617558ba74e8d7d291b5eb10e836d8f8f)을
선택해야 합니다. 일반 v0.29.0에는 필요한 좁은 x86-64 인라인 어셈블리 명령이
없으므로 이 복구 라인(0.29.0 + 유지보수 변경 4개)의 소스를 사용합니다.

```sh
git clone https://github.com/jihoop-lang/jihoop.git
git -C jihoop checkout 72ecd0a617558ba74e8d7d291b5eb10e836d8f8f
git clone --branch dot/recovery-0.29 https://github.com/jihoop-lang/jihoox.git
./jihoop/bootstrap/stage1
export PATH="$PWD/jihoop/out:$PATH"
export JIHOOP_LIB="$PWD/jihoop/lib"
cd jihoox
jihoop build --offline -O3
jihoop test --offline -O0 guest/headless
```

QEMU와 OVMF가 설치된 x86-64 Linux에서 마지막 테스트를 실행할 수 있습니다.
[이전 호환성 검사](https://github.com/jihoop-lang/jihoop/actions/runs/53190854211)에서
동일한 Jihoox 소스와 컴파일러로 headless 부팅, 선점 및 게스트 안에서의
커널 이미지 재빌드를 검사했습니다. 물리적 장치에서의 부팅을 새로 확인한
것은 아니며, 이 브랜치는 아직 별도 공개 릴리스가 아닙니다.

기존 데스크톱 의존성 모두가 이 복구 라인으로 이식되었다고 주장하지 않습니다.
잠긴 커밋은 그대로 보존하고 필요한 프로젝트를 선별적으로 복구합니다.
