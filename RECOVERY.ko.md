# Jihoox 복구와 Jihoop 0.33.0

현재 main은 기존 아카이브의 [51ae20d](https://github.com/jihoop-lang/jihoox/tree/51ae20d9313c5349352f3994cf9a9107111fbd5e)에서
시작한 복구 트리를 통합한 것입니다. 전원 차단 절차 개선과 `.jhp` 기반
시스템 프로그램을 보존합니다. [통합 커밋](https://github.com/jihoop-lang/jihoox/commit/a09c428a9e5d327e148a06029e935a6eb1c073d5)은
이전 main과 복구 커밋을 모두 부모로 삼으므로 두 개발 이력이 남습니다.
태그와 기존 릴리스는 변경하지 않았습니다.

## 사용하기

같은 디렉터리에 정식 [Jihoop v0.33.0](https://github.com/jihoop-lang/jihoop/tree/v0.33.0)과
Jihoox의 main 체크아웃을 둡니다. 이 릴리스의 소스 커밋은
`424a1076b67b9bbe137094417dfabcf2addb1dfa`이며, 일반 v0.29.0 이후 추가된
Jihoox에 필요한 좁은 x86-64 인라인 어셈블리 명령을 포함합니다.
Lambda `.jhl` 소스 또는 호환되지 않는 라이브러리와 혼용하지 마세요.

```sh
git clone --branch v0.33.0 --single-branch https://github.com/jihoop-lang/jihoop.git
git clone https://github.com/jihoop-lang/jihoox.git
./jihoop/bootstrap/stage1
export PATH="$PWD/jihoop/out:$PATH"
export JIHOOP_LIB="$PWD/jihoop/lib"
jihoop -C jihoop build jproof --offline
cd jihoox
jihoop ci proofs --offline
jihoop build --offline -O3
jihoop test --offline -O0 guest/headless
```

QEMU와 OVMF가 설치된 x86-64 Linux에서 마지막 테스트를 실행할 수 있습니다.
[복구 호환성 검사](https://github.com/jihoop-lang/jihoop/actions/runs/53190854211)는
이전 복구 컴파일러와 동일한 Jihoox 소스로 headless 부팅, 선점 및 게스트 안에서의
커널 이미지 재빌드를 확인했습니다. 정식 0.33.0에서도 원래 메모리 증명 검사와
부팅 이미지 빌드가 통과했으며, main의 CI는 QEMU 실행도 다시 확인합니다.
이 검사는 물리적 장치에서의 부팅 검증이나 별도 Jihoox 릴리스가 아닙니다.

기존 데스크톱 의존성 모두가 이 복구 라인으로 이식되었다고 주장하지 않습니다.
잠긴 커밋은 그대로 보존하고 필요한 프로젝트를 선별적으로 복구합니다.
