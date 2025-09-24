import {
    type PreprocessorGroup,
    type AST,
    parse,
} from "svelte/compiler"
import { walk } from "zimmerframe"

const shorthands = {
    w: "width",
    h: "height",
    p: "padding",
    r: "border-radius",
    bg: "background",
} as Record<string, string>

const transformAttr =
(attr: string) => "style:"+attr
    .replace(/\((.+)\)/, `"$1"`)
    .replace(/(.+?)(?=[{"])/, (_, x) => {
        return (shorthands[x] || x) + "="
    })

type RewriteInfo = {
    start: number
    end: number
    content: string
}

const rewrite =
(rewriteInfos: RewriteInfo[]) =>
(str: string) => {
    rewriteInfos
        .toSorted((a, b) => b.end - a.end)
        .forEach(({ start, end, content }) => {
            console.log("rewrite", str.substring(start, end))
            str = ""
                + str.substring(0, start)
                + content
                + str.substring(end)
        })
    return str
}

const myPre: PreprocessorGroup = {
    markup({ content }) {
        const parsed = parse(content, { modern: true }) as AST.SvelteNode
        //console.log(parsed)
        const state = {
            path: [] as string[],
            rewrite: [] as RewriteInfo[],
        }
        walk(parsed, state, {
            _(node, { next, state: { path } }) {
                if (path.includes("RegularElement"))
                    console.log("  ".repeat(path.length)+node.type)
                next({ ...state, path: [...path, node.type] })
            },
            Attribute(node, { next, state: { rewrite } }) {
                console.log("--", node.name)
                if (node.name.match(/[({]/)) {
                    rewrite.push({
                        start: node.start,
                        end: node.end,
                        content: transformAttr(node.name),
                    })    
                }
                next()
            },
        })

        console.log(state)
        return {
            code: rewrite(state.rewrite)(content),
        }
    }
}

export default {
    preprocess: myPre,
}
