window.__ModuleLoader__.load({
  id: "@tanzz/dsh-termdrift",
  factory(require) {
    const React = require("react");
    const h = React.createElement;
    const Panel = () => h("iframe", {
      src: "/termdrift/",
      title: "Termdrift · 术语流",
      style: {display:"block", width:"100%", height:"100%", minHeight:"0", flex:"1 1 0", border:0, background:"#151613"},
    });
    const Icon = () => h("svg", {width:20,height:20,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.7,"aria-hidden":true},
      h("path",{d:"M3 6h18M3 12h13M3 18h9"}));
    return {
      inject: ["slots","locale"],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register("termdrift",{
          zh: {"meta.title":"术语流","meta.description":"发现专业术语与追问","panel.label":"术语流"},
          en: {"meta.title":"Termdrift","meta.description":"Discover and explore terms","panel.label":"Termdrift"},
        }));
        const t=ctx.locale.bind("termdrift");
        ctx.slots.inject("main", () => ctx.slots.register({name:"main",key:"termdrift",locale:"termdrift"},Panel));
        ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({name:"sidebar.panellist",id:"termdrift",order:40,locale:"termdrift",label:()=>t("panel.label")},Icon));
      },
    };
  },
});
