import { Component, Input, OnInit } from '@angular/core';

@Component({
    selector: 'app-see-more-text',
    templateUrl: './see-more-text.component.html',
    styleUrls: ['./see-more-text.component.scss']
})
export class SeeMoreTextComponent implements OnInit {

    @Input() text: string;
    maxLength: number = 250;
    expanded: boolean = false;

    constructor() { }

    ngOnInit(): void {
    }

    toggleSeeMore() {
        this.expanded = !this.expanded;
    }

}
