import { defineConfig } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

// FSD 계층(아래부터). 각 계층은 자기보다 위 계층을 import하지 않는다. src/app(Next 경로)은 맨 위라 제한이 없다.
const layers = ['shared', 'entities', 'features', 'widgets', 'views', 'app'];
const layerRules = layers.slice(0, -1).map((layer, i) => {
  const upper = layers.slice(i + 1);
  return {
    files: [`src/${layer}/**`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: upper.map((u) => `@/${u}/**`),
              message: `${layer}는 위 계층(${upper.join('·')})을 참조하지 않아요.`,
            },
          ],
        },
      ],
    },
  };
});

// ESLint는 코드 문제만 본다. 모양은 Prettier(.prettierrc)가 맡는다
// eslint-config-next가 .next·out·build·next-env.d.ts를 이미 뺀다
// Prettier와 겹치는 모양 규칙을 끄는 prettier는 앞 설정을 덮어야 하니 맨 뒤에 둔다
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  ...layerRules,
  prettier,
]);
