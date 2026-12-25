import { describe, expect, it } from 'vitest'
import { bullhorn, cone, hallPass, levelCost, props, sub, tuner } from '../src/data/crew'
import { tree } from '../src/data/tree'
import { assign, canLight, equip, fresh, light, lungs, rates, role, rolePercent, train, unlockProp, volume, yell } from '../src/game'
import { loadout } from '../src/fight/setup'
import { beatWindow, echoGrace } from '../src/rhythm'

describe('crew', () => {
  it('charges Street Cred per level, raises the volume and stops at ten', () => {
    const s = fresh()
    s.cred = levelCost(0)
    expect(train(s, 0)).toBe(true)
    expect(train(s, 0)).toBe(false)
    expect(s.cred).toBe(0)
    expect(volume(s)).toBe(volume(fresh()) + 1)
    s.cred = 1e4
    while (train(s, 0));
    expect(s.crew[0]).toBe(10)
  })
  it('swaps roles and pays half again for the kid who suits one', () => {
    const s = fresh()
    s.crew = [10, 10, 10, 10]
    expect(rolePercent(s, 0)).toBe(90)
    assign(s, 1, 0)
    expect(s.roles).toEqual([1, 0, 2, 3])
    expect(role(s, 0)).toBeCloseTo(1.6)
    expect(loadout(s).lead).toBe(1)
  })
  it('moves a prop between kids instead of copying it', () => {
    const s = fresh()
    expect(equip(s, 1, bullhorn)).toBe(false)
    s.cred = props[bullhorn].cost
    expect(unlockProp(s, bullhorn)).toBe(true)
    expect(unlockProp(s, bullhorn)).toBe(false)
    equip(s, 1, bullhorn)
    equip(s, 0, bullhorn)
    expect(s.loadout).toEqual([bullhorn, cone, -1, -1])
    equip(s, 0, bullhorn)
    expect(s.loadout[0]).toBe(-1)
  })
  it('changes the bus and the fight for every prop', () => {
    const wear = (prop: number) => {
      const s = fresh()
      s.owned[1] = 10
      s.props.fill(true)
      s.loadout.fill(-1)
      equip(s, 1, prop)
      return s
    }
    const bare = fresh()
    bare.owned[1] = 10
    bare.loadout.fill(-1)
    expect(yell(wear(cone), 0.8, 1).gain).toBeCloseTo(yell(structuredClone(bare), 0.8, 1).gain * 1.2)
    expect(volume(wear(bullhorn))).toBe(volume(bare) + 8)
    expect(beatWindow(wear(tuner))).toBeCloseTo(beatWindow(bare) + 0.02)
    expect(rates(wear(sub)).passive).toBeCloseTo(rates(bare).passive * 1.15)
    expect(loadout(wear(bullhorn)).yell).toBeCloseTo(loadout(bare).yell * 1.25)
    expect(loadout(wear(hallPass)).perfect).toBeGreaterThan(loadout(bare).perfect)
    expect(loadout(wear(sub)).props[1]).toBe(sub)
  })
})

describe('acoustics lab', () => {
  it('has three branches of eight with every node reachable', () => {
    const s = fresh()
    s.cred = 1e4
    expect(tree).toHaveLength(24)
    for (let pass = 0; pass < 8; pass++) tree.forEach((_, i) => light(s, i))
    expect(s.tree.every(Boolean)).toBe(true)
    expect(1e4 - s.cred).toBe(tree.reduce((sum, { cost }) => sum + cost, 0))
  })
  it('locks a node until the ones before it are lit', () => {
    const s = fresh()
    s.cred = 100
    expect(canLight(s, 6)).toBe(false)
    expect(light(s, 1)).toBe(false)
    light(s, 0)
    expect(light(s, 1)).toBe(true)
  })
  it('widens the timing windows it says it does', () => {
    const s = fresh()
    const [lung, grace, beat] = [lungs(s), echoGrace(s), beatWindow(s)]
    s.tree[2] = s.tree[9] = s.tree[10] = true
    expect(lungs(s)).toBeCloseTo(lung * 0.85)
    expect(echoGrace(s)).toBeCloseTo(grace + 0.06)
    expect(beatWindow(s)).toBeCloseTo(beat + 0.015)
  })
})
