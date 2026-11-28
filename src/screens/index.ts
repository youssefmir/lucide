// The screen registry. Each screen lives in its own folder and default-exports its component.

import type { ComponentType } from 'react'
import type { ScreenId } from '../navigation'
import FallPreventionScreen from './fall-prevention'
import HearingSimulatorScreen from './hearing-simulator'
import HearingTestScreen from './hearing-test'
import PreventionScreen from './prevention'
import ProfileScreen from './profile'
import QuestionnaireScreen from './questionnaire'
import ResultScreen from './result'
import RewardsScreen from './rewards'
import VisionScreen from './vision'
import WatchScreen from './watch'
import WelcomeScreen from './welcome'

export const SCREENS: Record<ScreenId, { label: string; component: ComponentType }> = {
  welcome: { label: 'Welcome', component: WelcomeScreen },
  watch: { label: 'Watch', component: WatchScreen },
  'hearing-test': { label: 'Hearing', component: HearingTestScreen },
  'hearing-simulator': { label: 'Hear at 70', component: HearingSimulatorScreen },
  vision: { label: 'Vision', component: VisionScreen },
  questionnaire: { label: 'The rest', component: QuestionnaireScreen },
  result: { label: 'Result', component: ResultScreen },
  prevention: { label: 'Prevention', component: PreventionScreen },
  'fall-prevention': { label: 'Fall prevention', component: FallPreventionScreen },
  rewards: { label: 'Rewards', component: RewardsScreen },
  profile: { label: 'Profile', component: ProfileScreen },
}
