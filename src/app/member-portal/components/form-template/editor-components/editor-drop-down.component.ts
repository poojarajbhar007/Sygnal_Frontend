import { Directive, Host, OnInit, OnDestroy, Input } from '@angular/core';
import { ToolBarDropDownButtonComponent } from '@progress/kendo-angular-toolbar';
import { EditorComponent } from '@progress/kendo-angular-editor';
import { Subscription } from 'rxjs';
import { FormComponentTypes } from 'src/shared/constants/constant';

@Directive({
    selector: 'kendo-toolbar-dropdownbutton[editorDropDownDirective]'
})
export class EditorDropDownDirective implements OnInit, OnDestroy {

    @Input() datalist: [];

    private subs: Subscription[] = [];
    constructor(private dropDown: ToolBarDropDownButtonComponent, @Host() private editor: EditorComponent) { }

    public ngOnInit(): void {
        this.dropDown.data = this.datalist;
        this.dropDown.text = 'Please Select';
        this.subs.push(
            this.dropDown.itemClick.subscribe((i) => {
                let field;
                if(i.componentId == FormComponentTypes.SignaturePad){
                    field = '<p style="width: 332px; height: 200px; display: flex;"><%=' + i.value + '%></p>';
                }
                else if(i.componentId == FormComponentTypes.Image){
                    field = '<p style="width: 500px; height: 300px; display: flex;"><%=' + i.value + '%></p>';
                }
                else
                {
                    field = '<%=' + i.value + '%>';
                }
                this.editor.exec('insertText', { text: field });
            })
        );
    }

    public ngOnDestroy(): void { this.subs.forEach((sub) => sub.unsubscribe()); }
}