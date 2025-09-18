import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-mfa-auth',
  templateUrl: './mfa-auth.component.html',
  styleUrls: ['./mfa-auth.component.scss']
})
export class MfaAuthComponent {
  @Output() moveNext = new EventEmitter<void>();
  
  onMoveToNext(): void {
    this.moveNext.emit();
  }
}
