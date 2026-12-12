# Third-Party Notices

ToolHub includes code adapted from the following third-party project.

## UI Moments — guanmo-ai/ui-moments

- Source: https://github.com/guanmo-ai/ui-moments (original works in `gallery/originals/`)
- License: MIT
- Adapted works and where they live in ToolHub:
  - **Copy Button** → `components/CopyButton.tsx`, Share Link in `components/ResultActions.tsx`
  - **Download Ring** → Download button in `components/ResultActions.tsx`
  - **Like Burst** → `components/FavoriteButton.tsx`
  - **Bloom Toggle** + **Ink Switch** → `components/ThemeToggle.tsx`
  - **Odometer Stepper** (digit roll) → `components/motion/RollingValue.tsx`, used by `ResultCard` in `components/calculator/CalculatorField.tsx`
  - **Hold to Confirm** → `components/motion/HoldToConfirm.tsx`, used by `components/calculator/HistoryDrawer.tsx`
  - **Strength Meter** → `components/motion/StrengthMeter.tsx`, used by `components/tools/PasswordGeneratorClient.tsx` and `components/devtools/PasswordStrengthCheckerClient.tsx`
  - **Leaf Tabs** → `components/calculator/SegmentedControl.tsx`
  - **Notch Slider** and **Code Shake** → `components/calculator/CalculatorField.tsx` and `components/calculator/makeCalculatorClient.tsx`. Slider options live in `lib/calculator-types.ts`.
  - **Tide Progress** → `components/motion/TideProgress.tsx`, used by `components/devtools/IpCheckerClient.tsx` and `components/texttools/HashGeneratorClient.tsx`
  - **Ripple Pad** (single press ripple) → `components/ToolDirectoryCards.tsx` and `components/workspace/ToolHubExplorer.tsx`
  - Shared styles → `app/moments.css`; helpers → `components/motion/moments.ts`

Only the project's own original works were adapted; none of the third-party
component examples listed in the project's CREDITS.md were used.

```
MIT License

Copyright (c) 2026 guanmo-ai

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
