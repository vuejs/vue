import Vue from '../../dist/vue.runtime.common.js'
import { createRenderer } from '../../packages/vue-server-renderer'

describe('SSR: async ancestor data', () => {
  for (const output of ['string', 'stream']) {
    for (const resolution of ['sync', 'promise', 'callback']) {
      it(`inherits ancestor data with ${resolution} resolution (${output})`, done => {
        const Child = {
          render: h => h('div', {
            staticClass: 'child',
            style: { fontSize: '12px' }
          }, 'content')
        }
        const component = resolution === 'sync'
          ? Child
          : resolution === 'promise'
            ? () => Promise.resolve(Child)
            : resolve => { Promise.resolve().then(() => resolve(Child)) }
        const Parent = {
          render: h => h(component, {
            staticClass: 'parent',
            style: { fontWeight: 'bold' }
          })
        }
        const vm = new Vue({
          render: h => h(Parent, {
            staticClass: 'app',
            style: { color: 'red' },
            attrs: { title: 'ancestor' }
          })
        })
        const check = html => {
          expect(html).toContain('class="child parent app"')
          expect(html).toContain('font-size:12px;')
          expect(html).toContain('font-weight:bold;')
          expect(html).toContain('color:red;')
          expect(html).toContain('title="ancestor"')
          expect(html).toContain('>content</div>')
          done()
        }
        const renderer = createRenderer()
        if (output === 'string') {
          renderer.renderToString(vm, (err, html) => {
            if (err) return done.fail(err)
            check(html)
          })
        } else {
          let html = ''
          renderer.renderToStream(vm)
            .on('data', chunk => { html += chunk })
            .on('error', err => done.fail(err))
            .on('end', () => check(html))
        }
      })
    }
  }
})
