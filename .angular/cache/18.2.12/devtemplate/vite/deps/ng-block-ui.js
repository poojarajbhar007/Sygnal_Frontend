import {
  CommonModule,
  NgClass,
  NgIf
} from "./chunk-SXTGBHAX.js";
import {
  ChangeDetectorRef,
  Component,
  ComponentFactoryResolver$1,
  ComponentRef$1,
  Directive,
  Injectable,
  InjectionToken,
  Input,
  NgModule,
  Renderer2,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
  ViewEncapsulation$1,
  setClassMetadata,
  ɵɵadvance,
  ɵɵclassMapInterpolate2,
  ɵɵdefineComponent,
  ɵɵdefineDirective,
  ɵɵdefineInjectable,
  ɵɵdefineInjector,
  ɵɵdefineNgModule,
  ɵɵdirectiveInject,
  ɵɵelement,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵinject,
  ɵɵloadQuery,
  ɵɵnextContext,
  ɵɵprojection,
  ɵɵprojectionDef,
  ɵɵproperty,
  ɵɵpureFunction1,
  ɵɵqueryRefresh,
  ɵɵtemplate,
  ɵɵtemplateRefExtractor,
  ɵɵtext,
  ɵɵtextInterpolate1,
  ɵɵviewQuery
} from "./chunk-QKQRRSLH.js";
import "./chunk-X6P6ULQS.js";
import "./chunk-BUJGCZJG.js";
import {
  ReplaySubject
} from "./chunk-XGEPDYMI.js";
import "./chunk-XU634KHD.js";
import {
  __spreadValues
} from "./chunk-WOR4A3D2.js";

// node_modules/ng-block-ui/fesm2020/ng-block-ui.mjs
var _c0 = ["templateOutlet"];
var _c1 = (a0) => ({
  "active": a0
});
function BlockUIContentComponent_div_1_div_2_Template(rf, ctx) {
  if (rf & 1) {
    ɵɵelementStart(0, "div", 7);
    ɵɵtext(1);
    ɵɵelementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = ɵɵnextContext(2);
    ɵɵadvance();
    ɵɵtextInterpolate1(" ", ctx_r0.message || ctx_r0.defaultMessage, " ");
  }
}
function BlockUIContentComponent_div_1_Template(rf, ctx) {
  if (rf & 1) {
    ɵɵelementStart(0, "div", 4);
    ɵɵelement(1, "div", 5);
    ɵɵtemplate(2, BlockUIContentComponent_div_1_div_2_Template, 2, 1, "div", 6);
    ɵɵelementEnd();
  }
  if (rf & 2) {
    const ctx_r0 = ɵɵnextContext();
    ɵɵadvance(2);
    ɵɵproperty("ngIf", ctx_r0.message || ctx_r0.defaultMessage);
  }
}
function BlockUIContentComponent_2_ng_template_0_Template(rf, ctx) {
}
function BlockUIContentComponent_2_Template(rf, ctx) {
  if (rf & 1) {
    ɵɵtemplate(0, BlockUIContentComponent_2_ng_template_0_Template, 0, 0, "ng-template", null, 0, ɵɵtemplateRefExtractor);
  }
}
var _c2 = ["*"];
var BlockUIDefaultName = "block-ui-main";
var BlockUIActions = class {
};
BlockUIActions.START = "start";
BlockUIActions.STOP = "stop";
BlockUIActions.UPDATE = "update";
BlockUIActions.RESET = "reset";
BlockUIActions.RESET_GLOBAL = "reset_global";
BlockUIActions.UNSUBSCRIBE = "unsubscribe";
var BlockUIInstanceService = class {
  constructor() {
    this.blockUISettings = {};
    this.blockUIInstances = {};
    this.blockUISubject = new ReplaySubject(1);
    this.blockUIObservable = this.blockUISubject.asObservable();
    this.blockUIObservable.subscribe(this.blockUIMiddleware.bind(this));
  }
  getSettings() {
    return this.blockUISettings;
  }
  updateSettings(settings = {}) {
    this.blockUISettings = __spreadValues(__spreadValues({}, this.blockUISettings), settings);
  }
  decorate(name = BlockUIDefaultName) {
    const blockUI = {
      name,
      isActive: false,
      blockCount: 0,
      start: this.dispatch(this.blockUISubject, BlockUIActions.START, name),
      update: this.dispatch(this.blockUISubject, BlockUIActions.UPDATE, name),
      stop: this.dispatch(this.blockUISubject, BlockUIActions.STOP, name),
      reset: this.dispatch(this.blockUISubject, BlockUIActions.RESET, name),
      resetGlobal: this.dispatch(this.blockUISubject, BlockUIActions.RESET_GLOBAL, name),
      unsubscribe: this.dispatch(this.blockUISubject, BlockUIActions.UNSUBSCRIBE, name)
    };
    this.blockUIInstances[name] = this.blockUIInstances[name] || blockUI;
    return blockUI;
  }
  observe() {
    return this.blockUIObservable;
  }
  clearInstance(instanceName) {
    this.dispatch(this.blockUISubject, BlockUIActions.RESET, instanceName);
  }
  blockUIMiddleware({
    action,
    name
  }) {
    let isActive = null;
    switch (action) {
      case BlockUIActions.START:
        isActive = true;
        break;
      case BlockUIActions.STOP:
      case BlockUIActions.RESET:
        isActive = false;
        break;
    }
    if (isActive !== null) {
      this.blockUIInstances[name].isActive = isActive;
    }
  }
  dispatch(subject, action, name = BlockUIDefaultName) {
    return (message) => {
      subject.next({
        name,
        action,
        message
      });
    };
  }
};
BlockUIInstanceService.ɵfac = function BlockUIInstanceService_Factory(t) {
  return new (t || BlockUIInstanceService)();
};
BlockUIInstanceService.ɵprov = ɵɵdefineInjectable({
  token: BlockUIInstanceService,
  factory: BlockUIInstanceService.ɵfac
});
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BlockUIInstanceService, [{
    type: Injectable
  }], function() {
    return [];
  }, null);
})();
var template = `
<div class="block-ui-wrapper {{name}} {{className}}" [ngClass]="{ 'active': state.blockCount > 0 }">
  <div class="block-ui-spinner" *ngIf="!templateCmp">
    <div class="loader"></div>
    <div *ngIf="message || defaultMessage" class="message">
      {{ message || defaultMessage }}
    </div>
  </div>
  <ng-template *ngIf="templateCmp" #templateOutlet></ng-template>
</div>
`;
var BlockUIContentComponent = class {
  constructor(blockUI, resolver, changeDetectionRef) {
    this.blockUI = blockUI;
    this.resolver = resolver;
    this.changeDetectionRef = changeDetectionRef;
    this.name = BlockUIDefaultName;
    this.defaultBlockState = {
      startTimeouts: [],
      stopTimeouts: [],
      updateTimeouts: [],
      blockCount: 0,
      startCallCount: 0,
      stopCallCount: 0
    };
    this.state = __spreadValues({}, this.defaultBlockState);
  }
  ngOnInit() {
    this.settings = this.blockUI.getSettings();
    this.blockUISubscription = this.subscribeToBlockUI(this.blockUI.observe());
  }
  ngAfterViewInit() {
    try {
      if (!this.templateCmp) {
        return false;
      }
      if (this.templateCmp instanceof TemplateRef) {
        this.templateOutlet.createEmbeddedView(this.templateCmp);
      } else {
        const templateComp = this.resolver.resolveComponentFactory(this.templateCmp);
        this.templateCompRef = this.templateOutlet.createComponent(templateComp);
        this.updateBlockTemplate(this.message);
      }
    } catch (error) {
      console.error("ng-block-ui:", error);
    }
  }
  ngAfterViewChecked() {
    this.detectChanges();
  }
  subscribeToBlockUI(blockUI$) {
    return blockUI$.subscribe((event) => this.onDispatchedEvent(event));
  }
  onDispatchedEvent(event) {
    switch (event.action) {
      case BlockUIActions.START:
        this.onStart(event);
        break;
      case BlockUIActions.STOP:
        this.onStop(event);
        break;
      case BlockUIActions.UPDATE:
        this.onUpdate(event);
        break;
      case BlockUIActions.RESET:
        this.onReset(event);
        break;
      case BlockUIActions.RESET_GLOBAL:
        this.resetState();
        break;
      case BlockUIActions.UNSUBSCRIBE:
        this.onStop(event);
        this.onUnsubscribe(event.name);
        break;
    }
  }
  onStart({
    name,
    message
  }) {
    if (name === this.name) {
      const delay = this.delayStart ?? this.settings.delayStart ?? 0;
      this.state.startCallCount += 1;
      const startTimeout = setTimeout(() => {
        this.state.blockCount += 1;
        this.showBlock(message);
        this.updateInstanceBlockCount();
      }, delay);
      this.state.startTimeouts.push(startTimeout);
    }
  }
  onStop({
    name
  }) {
    if (name === this.name) {
      const stopCount = this.state.stopCallCount + 1;
      if (this.state.startCallCount - stopCount >= 0) {
        const delay = this.delayStop ?? this.settings.delayStop ?? 0;
        this.state.stopCallCount = stopCount;
        const stopTimeout = setTimeout(() => {
          this.state.blockCount -= 1;
          this.updateInstanceBlockCount();
          this.detectChanges();
        }, delay);
        this.state.stopTimeouts.push(stopTimeout);
      }
    }
  }
  onUpdate({
    name,
    message
  }) {
    if (name === this.name) {
      const delay = this.delayStart || this.settings.delayStart || 0;
      clearTimeout(this.state.updateTimeouts[0]);
      const updateTimeout = setTimeout(() => {
        this.updateMessage(message);
      }, delay);
      this.state.updateTimeouts.push(updateTimeout);
    }
  }
  onReset({
    name
  }) {
    if (name === this.name) {
      this.resetState();
    }
  }
  updateMessage(message) {
    this.showBlock(message);
  }
  showBlock(message) {
    this.message = message || this.defaultMessage || this.settings.message;
    this.updateBlockTemplate(this.message);
    this.detectChanges();
  }
  updateBlockTemplate(msg) {
    if (this.templateCompRef && this.templateCompRef instanceof ComponentRef$1) {
      this.templateCompRef.instance.message = msg;
    }
  }
  resetState() {
    [...this.state.startTimeouts, ...this.state.stopTimeouts, ...this.state.updateTimeouts].forEach(clearTimeout);
    this.state = __spreadValues({}, this.defaultBlockState);
    this.updateInstanceBlockCount();
    this.detectChanges();
  }
  onUnsubscribe(name) {
    if (this.blockUISubscription && name === this.name) {
      this.blockUISubscription.unsubscribe();
    }
  }
  updateInstanceBlockCount() {
    if (this.blockUI.blockUIInstances[this.name]) {
      const {
        blockCount
      } = this.state;
      this.blockUI.blockUIInstances[this.name].blockCount = blockCount;
    }
  }
  detectChanges() {
    if (!this.changeDetectionRef["destroyed"]) {
      this.changeDetectionRef.detectChanges();
    }
  }
  ngOnDestroy() {
    this.resetState();
    this.onUnsubscribe(this.name);
    this.blockUI.clearInstance(this.name);
  }
};
BlockUIContentComponent.ɵfac = function BlockUIContentComponent_Factory(t) {
  return new (t || BlockUIContentComponent)(ɵɵdirectiveInject(BlockUIInstanceService), ɵɵdirectiveInject(ComponentFactoryResolver$1), ɵɵdirectiveInject(ChangeDetectorRef));
};
BlockUIContentComponent.ɵcmp = ɵɵdefineComponent({
  type: BlockUIContentComponent,
  selectors: [["block-ui-content"]],
  viewQuery: function BlockUIContentComponent_Query(rf, ctx) {
    if (rf & 1) {
      ɵɵviewQuery(_c0, 5, ViewContainerRef);
    }
    if (rf & 2) {
      let _t;
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.templateOutlet = _t.first);
    }
  },
  inputs: {
    name: "name",
    delayStart: "delayStart",
    delayStop: "delayStop",
    defaultMessage: [0, "message", "defaultMessage"],
    templateCmp: [0, "template", "templateCmp"]
  },
  decls: 3,
  vars: 9,
  consts: [["templateOutlet", ""], [3, "ngClass"], ["class", "block-ui-spinner", 4, "ngIf"], [4, "ngIf"], [1, "block-ui-spinner"], [1, "loader"], ["class", "message", 4, "ngIf"], [1, "message"]],
  template: function BlockUIContentComponent_Template(rf, ctx) {
    if (rf & 1) {
      ɵɵelementStart(0, "div", 1);
      ɵɵtemplate(1, BlockUIContentComponent_div_1_Template, 3, 1, "div", 2)(2, BlockUIContentComponent_2_Template, 2, 0, null, 3);
      ɵɵelementEnd();
    }
    if (rf & 2) {
      ɵɵclassMapInterpolate2("block-ui-wrapper ", ctx.name, " ", ctx.className, "");
      ɵɵproperty("ngClass", ɵɵpureFunction1(7, _c1, ctx.state.blockCount > 0));
      ɵɵadvance();
      ɵɵproperty("ngIf", !ctx.templateCmp);
      ɵɵadvance();
      ɵɵproperty("ngIf", ctx.templateCmp);
    }
  },
  dependencies: [NgClass, NgIf],
  styles: [".block-ui-wrapper{display:none;position:fixed;height:100%;width:100%;top:0;left:0;background:rgba(0,0,0,.7);z-index:30000;cursor:wait}.block-ui-wrapper.block-ui-wrapper--element{position:absolute}.block-ui-wrapper.active{display:block}.block-ui-wrapper.block-ui-main{position:fixed}.block-ui-spinner,.block-ui-template{position:absolute;top:40%;margin:0 auto;left:0;right:0;transform:translateY(-50%)}.block-ui-spinner>.message{font-size:1.3em;text-align:center;color:#fff}.block-ui__element{position:relative}.loader,.loader:after{border-radius:50%;width:10em;height:10em}.loader{margin:7px auto;font-size:5px;position:relative;text-indent:-9999em;border-top:1.1em solid rgba(255,255,255,.2);border-right:1.1em solid rgba(255,255,255,.2);border-bottom:1.1em solid rgba(255,255,255,.2);border-left:1.1em solid #ffffff;transform:translateZ(0);animation:load8 1.1s infinite linear}@keyframes load8{0%{transform:rotate(0)}to{transform:rotate(360deg)}}\n"],
  encapsulation: 2
});
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BlockUIContentComponent, [{
    type: Component,
    args: [{
      selector: "block-ui-content",
      template,
      encapsulation: ViewEncapsulation$1.None,
      styles: [".block-ui-wrapper{display:none;position:fixed;height:100%;width:100%;top:0;left:0;background:rgba(0,0,0,.7);z-index:30000;cursor:wait}.block-ui-wrapper.block-ui-wrapper--element{position:absolute}.block-ui-wrapper.active{display:block}.block-ui-wrapper.block-ui-main{position:fixed}.block-ui-spinner,.block-ui-template{position:absolute;top:40%;margin:0 auto;left:0;right:0;transform:translateY(-50%)}.block-ui-spinner>.message{font-size:1.3em;text-align:center;color:#fff}.block-ui__element{position:relative}.loader,.loader:after{border-radius:50%;width:10em;height:10em}.loader{margin:7px auto;font-size:5px;position:relative;text-indent:-9999em;border-top:1.1em solid rgba(255,255,255,.2);border-right:1.1em solid rgba(255,255,255,.2);border-bottom:1.1em solid rgba(255,255,255,.2);border-left:1.1em solid #ffffff;transform:translateZ(0);animation:load8 1.1s infinite linear}@keyframes load8{0%{transform:rotate(0)}to{transform:rotate(360deg)}}\n"]
    }]
  }], function() {
    return [{
      type: BlockUIInstanceService
    }, {
      type: ComponentFactoryResolver$1
    }, {
      type: ChangeDetectorRef
    }];
  }, {
    name: [{
      type: Input
    }],
    delayStart: [{
      type: Input
    }],
    delayStop: [{
      type: Input
    }],
    defaultMessage: [{
      type: Input,
      args: ["message"]
    }],
    templateCmp: [{
      type: Input,
      args: ["template"]
    }],
    templateOutlet: [{
      type: ViewChild,
      args: ["templateOutlet", {
        read: ViewContainerRef
      }]
    }]
  });
})();
var BlockUIComponent = class {
  constructor(blockUI) {
    this.blockUI = blockUI;
  }
  ngOnInit() {
    this.name = this.name || BlockUIDefaultName;
    this.template = this.template || this.blockUI.blockUISettings.template;
  }
};
BlockUIComponent.ɵfac = function BlockUIComponent_Factory(t) {
  return new (t || BlockUIComponent)(ɵɵdirectiveInject(BlockUIInstanceService));
};
BlockUIComponent.ɵcmp = ɵɵdefineComponent({
  type: BlockUIComponent,
  selectors: [["block-ui"]],
  inputs: {
    name: "name",
    message: "message",
    delayStart: "delayStart",
    delayStop: "delayStop",
    template: "template"
  },
  ngContentSelectors: _c2,
  decls: 2,
  vars: 5,
  consts: [[3, "name", "message", "template", "delayStart", "delayStop"]],
  template: function BlockUIComponent_Template(rf, ctx) {
    if (rf & 1) {
      ɵɵprojectionDef();
      ɵɵprojection(0);
      ɵɵelement(1, "block-ui-content", 0);
    }
    if (rf & 2) {
      ɵɵadvance();
      ɵɵproperty("name", ctx.name)("message", ctx.message)("template", ctx.template)("delayStart", ctx.delayStart)("delayStop", ctx.delayStop);
    }
  },
  dependencies: [BlockUIContentComponent],
  encapsulation: 2
});
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BlockUIComponent, [{
    type: Component,
    args: [{
      selector: "block-ui",
      template: `
    <ng-content></ng-content>
    <block-ui-content
      [name]="name"
      [message]="message"
      [template]="template"
      [delayStart]="delayStart"
      [delayStop]="delayStop"
    >
    </block-ui-content>
  `,
      encapsulation: ViewEncapsulation$1.None
    }]
  }], function() {
    return [{
      type: BlockUIInstanceService
    }];
  }, {
    name: [{
      type: Input
    }],
    message: [{
      type: Input
    }],
    delayStart: [{
      type: Input
    }],
    delayStop: [{
      type: Input
    }],
    template: [{
      type: Input
    }]
  });
})();
var BlockUIService = class {
  constructor(blockUIInstance) {
    this.blockUIInstance = blockUIInstance;
    this.globalDispatch = this.blockUIInstance.decorate();
  }
  /**
  * Starts blocking for given BlockUI instance or instances
  */
  start(target, message) {
    this.dispatch(target, BlockUIActions.START, message);
  }
  /**
  * Stops blocking for given BlockUI instance or instances
  */
  stop(target) {
    this.dispatch(target, BlockUIActions.STOP);
  }
  /**
  * Reset blocking for given BlockUI instance or instances
  */
  reset(target) {
    this.dispatch(target, BlockUIActions.RESET);
  }
  /**
  * Reset blocking for all BlockUI instances
  */
  resetGlobal() {
    this.globalDispatch.resetGlobal();
  }
  /**
  * Updates message for given BlockUI instance or instances
  */
  update(target, message) {
    this.dispatch(target, BlockUIActions.UPDATE, message);
  }
  /**
  * Unsubscribes for given BlockUI instance or instances
  */
  unsubscribe(target) {
    this.dispatch(target, BlockUIActions.UNSUBSCRIBE);
  }
  /**
  * Checks if BlockUI is actively blocking
  */
  isActive(target = null) {
    const targets = target ? this.toArray(target) : null;
    const instances = this.blockUIInstance.blockUIInstances;
    return Object.keys(instances).some((key) => {
      if (!targets) {
        return instances[key].isActive;
      }
      return targets.indexOf(instances[key].name) >= 0 && instances[key].isActive;
    });
  }
  dispatch(target = [], type, message) {
    const instances = this.toArray(target);
    instances.forEach((i) => this.blockUIInstance.decorate(i)[type](message));
  }
  toArray(target = []) {
    return typeof target === "string" ? [target] : target;
  }
};
BlockUIService.ɵfac = function BlockUIService_Factory(t) {
  return new (t || BlockUIService)(ɵɵinject(BlockUIInstanceService));
};
BlockUIService.ɵprov = ɵɵdefineInjectable({
  token: BlockUIService,
  factory: BlockUIService.ɵfac
});
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BlockUIService, [{
    type: Injectable
  }], function() {
    return [{
      type: BlockUIInstanceService
    }];
  }, null);
})();
var BlockUIDirective = class {
  constructor(blockUIService, blockUIInstanceService, viewRef, templateRef, renderer, componentFactoryResolver) {
    this.blockUIService = blockUIService;
    this.blockUIInstanceService = blockUIInstanceService;
    this.viewRef = viewRef;
    this.templateRef = templateRef;
    this.renderer = renderer;
    this.componentFactoryResolver = componentFactoryResolver;
  }
  set blockUI(name) {
    this.blockTarget = name;
  }
  set blockUIMessage(message) {
    this.message = message;
  }
  set blockUITemplate(template2) {
    this.template = template2;
  }
  set blockUIDelayStart(delayStart) {
    this.delayStart = delayStart ? Number(delayStart) : null;
  }
  set blockUIDelayStop(delayStop) {
    this.delayStop = delayStop ? Number(delayStop) : null;
  }
  ngOnInit() {
    try {
      this.viewRef.createEmbeddedView(this.templateRef);
      const parentElement = this.getParentElement();
      if (parentElement && !this.isComponentInTemplate(parentElement)) {
        this.renderer.addClass(parentElement, "block-ui__element");
        this.blockUIComponentRef = this.createComponent();
        let blockUIContent = this.findContentNode(this.viewRef.element.nativeElement);
        if (blockUIContent) {
          const settings = this.blockUIInstanceService.getSettings();
          parentElement.appendChild(blockUIContent);
          this.blockUIComponentRef.instance.className = "block-ui-wrapper--element";
          this.blockUIComponentRef.instance.name = this.blockTarget || BlockUIDefaultName;
          if (this.message) this.blockUIComponentRef.instance.defaultMessage = this.message;
          if (this.delayStart) this.blockUIComponentRef.instance.delayStart = this.delayStart;
          if (this.delayStop) this.blockUIComponentRef.instance.delayStop = this.delayStop;
          if (this.template || settings.template) this.blockUIComponentRef.instance.templateCmp = this.template || settings.template;
        }
      }
    } catch (error) {
      console.error("ng-block-ui:", error);
    }
  }
  isComponentInTemplate(element) {
    const targetElement = element || {};
    let {
      children
    } = targetElement;
    children = Array.from(children || []).reverse();
    return children.some((el) => el && el.localName === "block-ui");
  }
  getParentElement() {
    const embeddedView = this.viewRef.get(0);
    return embeddedView.rootNodes[0];
  }
  // Needed for IE (#17)
  findContentNode(element) {
    const nextSibling = element.nextSibling || {};
    const previousSibling = element.previousSibling || {};
    return [nextSibling, nextSibling.nextSibling, previousSibling, previousSibling.previousSibling].find((e) => e && e.localName === "block-ui-content");
  }
  createComponent() {
    const resolvedBlockUIComponent = this.componentFactoryResolver.resolveComponentFactory(BlockUIContentComponent);
    return this.viewRef.createComponent(resolvedBlockUIComponent);
  }
  ngOnDestroy() {
    if (this.blockTarget) {
      this.blockUIService.reset(this.blockTarget);
    }
  }
};
BlockUIDirective.ɵfac = function BlockUIDirective_Factory(t) {
  return new (t || BlockUIDirective)(ɵɵdirectiveInject(BlockUIService), ɵɵdirectiveInject(BlockUIInstanceService), ɵɵdirectiveInject(ViewContainerRef), ɵɵdirectiveInject(TemplateRef), ɵɵdirectiveInject(Renderer2), ɵɵdirectiveInject(ComponentFactoryResolver$1));
};
BlockUIDirective.ɵdir = ɵɵdefineDirective({
  type: BlockUIDirective,
  selectors: [["", "blockUI", ""]],
  inputs: {
    blockUI: "blockUI",
    blockUIMessage: "blockUIMessage",
    blockUITemplate: "blockUITemplate",
    blockUIDelayStart: "blockUIDelayStart",
    blockUIDelayStop: "blockUIDelayStop"
  }
});
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BlockUIDirective, [{
    type: Directive,
    args: [{
      selector: "[blockUI]"
    }]
  }], function() {
    return [{
      type: BlockUIService
    }, {
      type: BlockUIInstanceService
    }, {
      type: ViewContainerRef
    }, {
      type: TemplateRef
    }, {
      type: Renderer2
    }, {
      type: ComponentFactoryResolver$1
    }];
  }, {
    blockUI: [{
      type: Input
    }],
    blockUIMessage: [{
      type: Input
    }],
    blockUITemplate: [{
      type: Input
    }],
    blockUIDelayStart: [{
      type: Input
    }],
    blockUIDelayStop: [{
      type: Input
    }]
  });
})();
var BlockUIServiceInstance = new BlockUIInstanceService();
var BlockUIModuleSettings = new InjectionToken("BlockUIModuleSettings");
function provideInstance(settings) {
  BlockUIServiceInstance.updateSettings(settings);
  return BlockUIServiceInstance;
}
var BlockUIModule = class _BlockUIModule {
  static forRoot(settings = {}) {
    return {
      ngModule: _BlockUIModule,
      providers: [{
        provide: BlockUIModuleSettings,
        useValue: settings
      }, {
        provide: BlockUIInstanceService,
        useFactory: provideInstance,
        deps: [BlockUIModuleSettings]
      }, BlockUIService]
    };
  }
};
BlockUIModule.ɵfac = function BlockUIModule_Factory(t) {
  return new (t || BlockUIModule)();
};
BlockUIModule.ɵmod = ɵɵdefineNgModule({
  type: BlockUIModule,
  declarations: [BlockUIComponent, BlockUIDirective, BlockUIContentComponent],
  imports: [CommonModule],
  exports: [BlockUIComponent, BlockUIDirective, BlockUIContentComponent]
});
BlockUIModule.ɵinj = ɵɵdefineInjector({
  imports: [CommonModule]
});
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(BlockUIModule, [{
    type: NgModule,
    args: [{
      imports: [CommonModule],
      entryComponents: [BlockUIComponent, BlockUIContentComponent],
      declarations: [BlockUIComponent, BlockUIDirective, BlockUIContentComponent],
      exports: [BlockUIComponent, BlockUIDirective, BlockUIContentComponent]
    }]
  }], null, null);
})();
var blockInstanceGuid = 1;
function BlockUI(blockName, settings = {}) {
  if (!settings.scopeToInstance) {
    return function(target, propertyKey) {
      target[propertyKey] = BlockUIServiceInstance.decorate(blockName);
    };
  }
  return function(target, key) {
    const secret = `_${key}-block-ui`;
    Object.defineProperty(target, key, {
      get: function() {
        if (this[secret]) {
          return this[secret];
        }
        const instanceName = `${blockName}-${blockInstanceGuid++}`;
        this[secret] = BlockUIServiceInstance.decorate(instanceName);
        return this[secret];
      },
      set: function(value) {
        this[secret] = value;
      }
    });
  };
}
export {
  BlockUIDefaultName as BLOCKUI_DEFAULT,
  BlockUI,
  BlockUIComponent,
  BlockUIContentComponent,
  BlockUIDirective,
  BlockUIModule,
  BlockUIService
};
//# sourceMappingURL=ng-block-ui.js.map
