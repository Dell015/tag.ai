import coreWebVitals from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'public/**', 'supabase/functions/**', 'next-env.d.ts', 'Claude outputs/**'] },
  ...coreWebVitals,
  ...typescript,
  {
    // These five rules exist for the React Compiler, which TagAi does not use. The rest of the hooks rules stay on.
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
    },
  },
];

export default config;
