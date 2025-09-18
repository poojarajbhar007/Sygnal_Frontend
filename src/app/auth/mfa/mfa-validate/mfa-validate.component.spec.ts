import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MfaValidateComponent } from './mfa-validate.component';

describe('MfaValidateComponent', () => {
  let component: MfaValidateComponent;
  let fixture: ComponentFixture<MfaValidateComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MfaValidateComponent]
    });
    fixture = TestBed.createComponent(MfaValidateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
