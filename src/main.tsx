import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
/*
 * Piloto Astryx: fontes, componentes e tema neutro antes dos estilos
 * do app. O reset.css do Astryx fica de fora: ele zera o estilo de
 * todos os botões e campos da página, e a parte do app que ainda não
 * migrou perderia a aparência.
 */
import '@astryxdesign/theme-neutral/fonts.css'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/theme-neutral/theme.css'
import './index.css'
import './responsive.css'
import { Theme } from '@astryxdesign/core'
import { neutralTheme } from '@astryxdesign/theme-neutral/built'
import App from './App.tsx'
import { DialogHost } from './ui/DialogHost'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={neutralTheme}>
      <App />
      <DialogHost />
    </Theme>
  </StrictMode>,
)

/*
 * Piloto Astryx: sem service worker, para não disputar o cache da
 * versão publicada (que fica na raiz do mesmo site).
 */

/*
 * Testes de console: carregados somente em desenvolvimento.
 *
 * Em produção, import.meta.env.DEV é false, o Vite remove
 * este bloco e os arquivos de src/test não entram no bundle.
 */
if (import.meta.env.DEV) {
  void Promise.all([
    import('./test/TestComplex'),
    import('./test/TestImpedances'),
    import('./test/TestSeries'),
    import('./test/TestCurrent'),
    import('./test/TestPhasor'),
    import('./test/TestPhasorReverse'),
    import('./test/TestPower'),
    import('./test/TestPowerDetails'),
    import('./test/TestACAnalyzer'),
    import('./test/TestCircuitBuilder'),
    import('./test/TestCircuitAnalyzer'),
    import('./test/TestConnections'),
    import('./test/TestCircuitModel'),
    import('./test/TestCircuitModelBuilder'),
    import('./test/TestCircuitObject'),
    import('./test/TestSourceVoltage'),
    import('./test/TestCircuitHelper'),
    import('./test/TestCircuitFrequency'),
    import('./test/TestCircuitGraph'),
    import('./test/TestMnaElectricalResults'),
    import('./test/TestMnaTopologies'),
    import('./test/TestPhasorDiagram'),
    import('./test/TestWaveform'),
    import('./test/TestCurrentSource'),
    import('./test/TestCircuitFile'),
    import('./test/TestPowerWave'),
    import('./test/TestFrequencySweep'),
    import('./test/TestCanvasZoom'),
    import('./test/TestCircuitAnimation'),
    import('./test/TestArbitraryTopologies'),
    import('./test/TestMultipleSources'),
    import('./test/TestReport'),
    import('./test/TestMotor'),
  ])
}
