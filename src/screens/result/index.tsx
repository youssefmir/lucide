// Placeholder from issue 01. Issue 09 draws the circle, issue 10 writes the plan.

import { getLever, priorityActions } from '../../levers'
import { useNavigation } from '../../navigation'
import { useCheckup } from '../../state/CheckupContext'
import { Button, NumberedItem, Screen, StatusDot } from '../../ui'

export default function ResultScreen() {
  const { goTo } = useNavigation()
  const { statuses, reset } = useCheckup()
  const actions = priorityActions(statuses)

  return (
    <Screen
      id="result"
      quiet="45 % of the circle is in your hands."
      title="Start with these 3."
      footer={
        <Button
          variant="secondary"
          onClick={() => {
            reset()
            goTo('welcome')
          }}
        >
          Start again
        </Button>
      }
    >
      <ol className="max-w-2xl">
        {actions.map((id, i) => {
          const lever = getLever(id)
          return (
            <NumberedItem
              key={id}
              n={i + 1}
              title={
                <span className="flex items-center gap-3">
                  <StatusDot status={statuses[id]} />
                  {lever.label}
                </span>
              }
            >
              {lever.share.toFixed(1)} % of dementia cases are linked to {lever.label.toLowerCase()}.
            </NumberedItem>
          )
        })}
      </ol>
    </Screen>
  )
}
