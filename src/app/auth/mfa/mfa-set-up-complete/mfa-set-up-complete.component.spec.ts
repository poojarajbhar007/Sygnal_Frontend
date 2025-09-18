import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MfaSetUpCompleteComponent } from './mfa-set-up-complete.component';

describe('MfaSetUpCompleteComponent', () => {
  let component: MfaSetUpCompleteComponent;
  let fixture: ComponentFixture<MfaSetUpCompleteComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MfaSetUpCompleteComponent]
    });
    fixture = TestBed.createComponent(MfaSetUpCompleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
